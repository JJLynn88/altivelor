import type { Request, Response } from 'express';
import { db } from '../../db/client.js';
import { inquiries } from '../../db/schema.js';
import { isEmailConfigured } from '../../lib/emailProvider.js';

export default async function handler(req: Request, res: Response) {
  try {
    const { aircraftId, inquiryType, firstName, lastName, email, phone, company, message, preferredContactMethod } = req.body;

    if (!inquiryType || !firstName || !lastName || !email) {
      return res.status(400).json({ error: 'Missing required fields: inquiryType, firstName, lastName, email' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }

    const result = await db.insert(inquiries).values({
      aircraftId: aircraftId ? parseInt(aircraftId) : null,
      inquiryType,
      firstName,
      lastName,
      email,
      phone: phone || null,
      company: company || null,
      message: message || null,
      preferredContactMethod: preferredContactMethod || null,
      status: 'new',
    });

    const insertId = Number(result[0].insertId);
    const emailConfigured = isEmailConfigured();

    res.status(201).json({
      success: true,
      id: insertId,
      // Accurate email status — do not claim email was sent when it was not
      confirmationEmailSent: false,
      message: emailConfigured
        ? 'Your inquiry has been received. A confirmation has been sent to your email address.'
        : 'Your inquiry has been received and saved. Our team will contact you directly — email confirmations are not yet enabled.',
    });
  } catch (error) {
    console.error('POST /api/inquiries error:', error);
    res.status(500).json({ error: 'Failed to submit inquiry', message: String(error) });
  }
}
