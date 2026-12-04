import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

// ── Value estimation engine ───────────────────────────────────────────────────
// This is a structured, rules-based estimator. It does NOT invent transaction
// prices. It applies documented adjustments to a base asking-price range derived
// from the market_reference_data table. All methodology is disclosed in the response.

interface EstimateInput {
  manufacturer: string;
  model: string;
  yearOfManufacture: number;
  airframeHours?: number;
  landings?: number;
  engine1Hours?: number;
  engine2Hours?: number;
  engineProgramEnrolled?: boolean;
  airframeProgramEnrolled?: boolean;
  lastInspectionStatus?: 'current' | 'overdue' | 'unknown';
  interiorCondition?: 'excellent' | 'good' | 'fair' | 'poor';
  damageHistory?: boolean;
  damageDescription?: string;
  marketConditions?: 'strong' | 'neutral' | 'soft';
  requesterEmail?: string;
  requesterCompany?: string;
  requesterType?: string;
}

interface ReferenceRow {
  asking_price_low: number | null;
  asking_price_high: number | null;
  asking_price_median: number | null;
  asking_price_sample_size: number | null;
  data_quality: string;
  disclosure_note: string;
}

function applyAdjustments(
  base: number,
  input: EstimateInput,
  currentYear: number,
): { adjusted: number; factors: string[] } {
  let adj = base;
  const factors: string[] = [];

  // Age adjustment: ~3-5% per year for mature types, less for new
  const age = currentYear - input.yearOfManufacture;
  if (age > 0) {
    const annualDepreciation = age <= 3 ? 0.04 : age <= 8 ? 0.05 : 0.035;
    const ageFactor = Math.max(0.35, 1 - age * annualDepreciation);
    adj *= ageFactor;
    factors.push(`Age (${age} years): ${((1 - ageFactor) * 100).toFixed(1)}% depreciation applied`);
  }

  // Airframe hours — high hours reduce value
  if (input.airframeHours !== undefined && input.airframeHours > 0) {
    const avgAnnualHours = age > 0 ? input.airframeHours / age : input.airframeHours;
    if (avgAnnualHours > 600) {
      adj *= 0.94;
      factors.push('High utilization (>600 hrs/yr): −6% adjustment');
    } else if (avgAnnualHours < 200) {
      adj *= 1.02;
      factors.push('Low utilization (<200 hrs/yr): +2% adjustment');
    }
  }

  // Engine program enrollment — significant value driver
  if (input.engineProgramEnrolled) {
    adj *= 1.08;
    factors.push('Engine maintenance program enrolled: +8% adjustment');
  } else {
    adj *= 0.93;
    factors.push('No engine maintenance program: −7% adjustment');
  }

  // Airframe program enrollment
  if (input.airframeProgramEnrolled) {
    adj *= 1.03;
    factors.push('Airframe maintenance program enrolled: +3% adjustment');
  }

  // Inspection status
  if (input.lastInspectionStatus === 'current') {
    adj *= 1.02;
    factors.push('Inspection current: +2% adjustment');
  } else if (input.lastInspectionStatus === 'overdue') {
    adj *= 0.92;
    factors.push('Inspection overdue: −8% adjustment');
  }

  // Interior condition
  if (input.interiorCondition === 'excellent') {
    adj *= 1.04;
    factors.push('Interior condition excellent: +4% adjustment');
  } else if (input.interiorCondition === 'good') {
    // no adjustment — baseline
    factors.push('Interior condition good: no adjustment (baseline)');
  } else if (input.interiorCondition === 'fair') {
    adj *= 0.94;
    factors.push('Interior condition fair: −6% adjustment');
  } else if (input.interiorCondition === 'poor') {
    adj *= 0.86;
    factors.push('Interior condition poor: −14% adjustment');
  }

  // Damage history
  if (input.damageHistory) {
    adj *= 0.88;
    factors.push('Damage history disclosed: −12% adjustment (varies significantly by severity)');
  }

  // Market conditions
  if (input.marketConditions === 'strong') {
    adj *= 1.05;
    factors.push('Strong market conditions: +5% adjustment');
  } else if (input.marketConditions === 'soft') {
    adj *= 0.95;
    factors.push('Soft market conditions: −5% adjustment');
  }

  return { adjusted: adj, factors };
}

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const input = req.body as EstimateInput;

    if (!input.manufacturer || !input.model || !input.yearOfManufacture) {
      res.status(400).json({ error: 'manufacturer, model, and yearOfManufacture are required.' });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    // Fetch most recent reference data for this type
    const [rows] = await conn.execute(
      `SELECT asking_price_low, asking_price_high, asking_price_median,
              asking_price_sample_size, data_quality, disclosure_note
       FROM market_reference_data
       WHERE manufacturer = ? AND model = ?
       ORDER BY data_year DESC, data_quarter DESC
       LIMIT 1`,
      [input.manufacturer, input.model]
    ) as [ReferenceRow[], unknown];

    const currentYear = new Date().getFullYear();
    let estimateLow: number | null = null;
    let estimateMid: number | null = null;
    let estimateHigh: number | null = null;
    let estimateBasis = '';
    let adjustmentFactors: string[] = [];
    let hasReferenceData = false;
    let referenceDisclosure = '';

    if (rows.length > 0 && rows[0].asking_price_median !== null) {
      hasReferenceData = true;
      const ref = rows[0];
      referenceDisclosure = ref.disclosure_note;

      const median = ref.asking_price_median as number;
      const lowBase = ref.asking_price_low !== null ? (ref.asking_price_low as number) : median * 0.85;
      const midBase = median;
      const highBase = ref.asking_price_high !== null ? (ref.asking_price_high as number) : median * 1.15;

      const { adjusted: adjLow, factors } = applyAdjustments(lowBase, input, currentYear);
      const { adjusted: adjMid } = applyAdjustments(midBase, input, currentYear);
      const { adjusted: adjHigh } = applyAdjustments(highBase, input, currentYear);

      adjustmentFactors = factors;
      estimateLow = Math.round(adjLow / 50000) * 50000;
      estimateMid = Math.round(adjMid / 50000) * 50000;
      estimateHigh = Math.round(adjHigh / 50000) * 50000;

      estimateBasis = `Estimate derived from observed asking prices for ${input.manufacturer} ${input.model} aircraft (${ref.asking_price_sample_size ?? 'limited'} listings observed), adjusted for the specific aircraft's age, utilization, maintenance program status, inspection status, interior condition, damage history, and market conditions. This is an indicative range only — not a certified appraisal.`;
    } else {
      estimateBasis = `No current market reference data is available for ${input.manufacturer} ${input.model}. A value estimate cannot be generated without reference data. Please contact Altivelor for a manual assessment.`;
    }

    // Persist the estimate request
    await conn.execute(
      `INSERT INTO market_value_estimates
         (manufacturer, model, year_of_manufacture, airframe_hours, landings,
          engine1_hours, engine2_hours, engine_program_enrolled, airframe_program_enrolled,
          last_inspection_status, interior_condition, damage_history, damage_description,
          market_conditions, estimate_low, estimate_mid, estimate_high,
          estimate_basis, methodology_note, data_sources_note,
          requester_email, requester_company, requester_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        input.manufacturer, input.model, input.yearOfManufacture,
        input.airframeHours ?? null, input.landings ?? null,
        input.engine1Hours ?? null, input.engine2Hours ?? null,
        input.engineProgramEnrolled ? 1 : 0,
        input.airframeProgramEnrolled ? 1 : 0,
        input.lastInspectionStatus ?? null,
        input.interiorCondition ?? null,
        input.damageHistory ? 1 : 0,
        input.damageDescription ?? null,
        input.marketConditions ?? 'neutral',
        estimateLow, estimateMid, estimateHigh,
        estimateBasis,
        'Rules-based adjustment model applied to observed asking-price ranges. Adjustments for age, utilization, maintenance program enrollment, inspection status, interior condition, damage history, and market conditions. This is not a certified appraisal.',
        'Asking-price ranges from publicly listed aircraft on major aviation marketplaces. NOT transaction prices.',
        input.requesterEmail ?? null,
        input.requesterCompany ?? null,
        input.requesterType ?? null,
      ]
    );

    res.json({
      ok: true,
      hasEstimate: hasReferenceData,
      manufacturer: input.manufacturer,
      model: input.model,
      yearOfManufacture: input.yearOfManufacture,
      estimate: hasReferenceData ? {
        low: estimateLow,
        mid: estimateMid,
        high: estimateHigh,
        currency: 'USD',
        basis: estimateBasis,
        adjustmentFactors,
      } : null,
      methodology: {
        note: 'This estimate is produced by a rules-based adjustment model applied to observed asking-price ranges from public listings. It is NOT a certified appraisal, NOT based on verified transaction prices, and should NOT be relied upon for financing, insurance, legal, or investment decisions. For a certified appraisal, engage a qualified aviation appraiser.',
        dataSource: 'Observed asking prices from publicly listed aircraft on major aviation marketplaces.',
        referenceDisclosure: referenceDisclosure || 'No reference data available for this aircraft type.',
        certifiedAppraisalNote: 'For financing, insurance, estate, or legal purposes, a certified appraisal from a qualified aviation appraiser (NAAA member or equivalent) is required. Altivelor can coordinate a referral.',
      },
    });
  } catch (err) {
    console.error('Value estimate POST error:', err);
    res.status(500).json({ error: 'Estimate failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}
