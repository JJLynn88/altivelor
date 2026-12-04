import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const b = req.body as Record<string, unknown>;
    if (!b.companyName || !b.contactName || !b.email || !b.serviceCategories) {
      res.status(400).json({ error: 'companyName, contactName, email, and serviceCategories are required.' });
      return;
    }

    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    const cats = Array.isArray(b.serviceCategories)
      ? b.serviceCategories.join(', ')
      : String(b.serviceCategories);

    await conn.execute(
      `INSERT INTO private_office_provider_applications
         (company_name, contact_name, email, phone, website, service_categories,
          geographic_coverage, licenses_certifications, years_in_operation, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(b.companyName), String(b.contactName), String(b.email),
        b.phone ? String(b.phone) : null,
        b.website ? String(b.website) : null,
        cats,
        b.geographicCoverage ? String(b.geographicCoverage) : null,
        b.licensesCertifications ? String(b.licensesCertifications) : null,
        b.yearsInOperation ? Number(b.yearsInOperation) : null,
        b.description ? String(b.description) : null,
      ]
    );

    res.status(201).json({
      ok: true,
      message: 'Provider application received. The Altivelor Private Office team will review your application and respond within five business days. Acceptance is not guaranteed.',
    });
  } catch (err) {
    console.error('Private Office provider application POST error:', err);
    res.status(500).json({ error: 'Submission failed', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}
