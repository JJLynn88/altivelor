import type { Request, Response } from 'express';
import { db } from '../../../db/client.js';
import { exchangeSellers } from '../../../db/schema.js';
import { randomBytes } from 'crypto';
import { newPublicVerificationId } from '../../../lib/verification-credentials.js';

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body as Record<string, unknown>;
    const required = ['firstName', 'lastName', 'email', 'sellerRole'];
    for (const f of required) {
      if (!body[f]) {
        res.status(400).json({ error: `Missing required field: ${f}` });
        return;
      }
    }

    const sessionToken = randomBytes(32).toString('hex');

    const publicVerificationId = newPublicVerificationId('slr');
    const [result] = await db.insert(exchangeSellers).values({
      sessionToken,
      publicVerificationId,
      firstName: String(body.firstName),
      lastName: String(body.lastName),
      email: String(body.email),
      phone: body.phone ? String(body.phone) : undefined,
      company: body.company ? String(body.company) : undefined,
      country: body.country ? String(body.country) : undefined,
      sellerRole: String(body.sellerRole),
      authorityDocumentDescription: body.authorityDocumentDescription ? String(body.authorityDocumentDescription) : undefined,
      representedByBroker: Boolean(body.representedByBroker),
      brokerName: body.brokerName ? String(body.brokerName) : undefined,
      brokerFirm: body.brokerFirm ? String(body.brokerFirm) : undefined,
      brokerEmail: body.brokerEmail ? String(body.brokerEmail) : undefined,
      brokerCompensationDisclosed: Boolean(body.brokerCompensationDisclosed),
      brokerCompensationTerms: body.brokerCompensationTerms ? String(body.brokerCompensationTerms) : undefined,
    });

    res.status(201).json({
      ok: true,
      id: result.insertId,
      sessionToken,
      publicVerificationId,
      message: 'Seller registration received. Altivelor will review your identity and authority documentation before activating your account.',
    });
  } catch (err) {
    console.error('Exchange seller POST error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
}
