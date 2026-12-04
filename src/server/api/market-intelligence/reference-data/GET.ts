import type { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import { getDatabaseCredentials } from '../../../db/config.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  let conn: mysql.Connection | null = null;
  try {
    const cfg = getDatabaseCredentials();
    conn = await mysql.createConnection({
      host: cfg.host, port: cfg.port, user: cfg.user,
      password: cfg.password, database: cfg.database,
      ssl: { rejectUnauthorized: false },
    });

    const manufacturer = req.query.manufacturer as string | undefined;
    const model = req.query.model as string | undefined;

    let sql = `
      SELECT id, manufacturer, model, data_year, data_quarter,
             asking_price_low, asking_price_high, asking_price_median, asking_price_sample_size,
             avg_days_on_market, median_days_on_market, dom_sample_size,
             total_fleet_size, units_for_sale, pct_fleet_for_sale,
             annual_deliveries, backlog_units,
             data_source, data_quality, disclosure_note
      FROM market_reference_data
      WHERE 1=1
    `;
    const params: string[] = [];

    if (manufacturer) { sql += ' AND manufacturer = ?'; params.push(manufacturer); }
    if (model) { sql += ' AND model = ?'; params.push(model); }
    sql += ' ORDER BY manufacturer, model, data_year DESC, data_quarter DESC';

    const [rows] = await conn.execute(sql, params);

    res.json({
      data: rows,
      disclaimer: 'All market reference data represents observed asking prices from public listings — NOT verified transaction prices. Actual transaction prices are confidential. Sample sizes are small and may not be representative. This data is indicative only and should not be relied upon for valuation, financing, insurance, or investment decisions. Altivelor does not warrant the accuracy or completeness of this data.',
    });
  } catch (err) {
    console.error('Market reference data GET error:', err);
    res.status(500).json({ error: 'Failed to fetch reference data', message: String(err) });
  } finally {
    if (conn) await conn.end().catch(() => {});
  }
}
