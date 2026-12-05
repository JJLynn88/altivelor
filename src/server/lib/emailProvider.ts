/**
 * Configurable email delivery interface.
 *
 * This module provides a single `sendEmail()` function that routes to the
 * configured transactional email provider.  When no provider is configured,
 * it logs the email to the server console and returns a "not configured"
 * result — it does NOT silently succeed.
 *
 * SUPPORTED PROVIDERS (configure via secrets):
 *   - Resend:     RESEND_API_KEY
 *   - SendGrid:   SENDGRID_API_KEY
 *   - Postmark:   POSTMARK_SERVER_TOKEN
 *
 * Set EMAIL_FROM_ADDRESS to the verified sender address for your provider.
 *
 * IMPORTANT: Until a provider is configured, all form submissions save to the
 * database only.  API responses must accurately reflect this — do not tell
 * customers a confirmation email was sent when it was not.
 */

import { getSecret } from '#airo/secrets';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailResult {
  sent: boolean;
  provider: string | null;
  error?: string;
}

/**
 * Detect which email provider is configured.
 * Returns the provider name and API key, or null if none configured.
 */
function detectProvider(): { name: string; key: string } | null {
  try {
    const resend = getSecret('RESEND_API_KEY');
    if (resend && String(resend).startsWith('re_')) {
      return { name: 'resend', key: String(resend) };
    }
  } catch { /* not configured */ }

  try {
    const sendgrid = getSecret('SENDGRID_API_KEY');
    if (sendgrid && String(sendgrid).startsWith('SG.')) {
      return { name: 'sendgrid', key: String(sendgrid) };
    }
  } catch { /* not configured */ }

  try {
    const postmark = getSecret('POSTMARK_SERVER_TOKEN');
    if (postmark && String(postmark).length > 10) {
      return { name: 'postmark', key: String(postmark) };
    }
  } catch { /* not configured */ }

  return null;
}

/**
 * Get the configured sender address.
 */
function getFromAddress(): string {
  try {
    const from = getSecret('EMAIL_FROM_ADDRESS');
    if (from && String(from).includes('@')) return String(from);
  } catch { /* not configured */ }
  return 'noreply@altivelor.com';
}

/**
 * Send an email via the configured provider.
 *
 * Returns { sent: false, provider: null } when no provider is configured.
 * Never throws — errors are returned in the result object.
 */
export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const provider = detectProvider();

  if (!provider) {
    // No email provider configured — log and return accurate result
    console.log('[Email] No provider configured. Email NOT sent:', {
      to: message.to,
      subject: message.subject,
    });
    return {
      sent: false,
      provider: null,
      error: 'No email provider configured. Set RESEND_API_KEY, SENDGRID_API_KEY, or POSTMARK_SERVER_TOKEN.',
    };
  }

  const from = getFromAddress();

  try {
    if (provider.name === 'resend') {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${provider.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      });
      if (!response.ok) {
        const err = await response.text();
        return { sent: false, provider: 'resend', error: err };
      }
      return { sent: true, provider: 'resend' };
    }

    if (provider.name === 'sendgrid') {
      const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${provider.key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: message.to }] }],
          from: { email: from },
          subject: message.subject,
          content: [
            { type: 'text/plain', value: message.text },
            ...(message.html ? [{ type: 'text/html', value: message.html }] : []),
          ],
        }),
      });
      if (!response.ok) {
        const err = await response.text();
        return { sent: false, provider: 'sendgrid', error: err };
      }
      return { sent: true, provider: 'sendgrid' };
    }

    if (provider.name === 'postmark') {
      const response = await fetch('https://api.postmarkapp.com/email', {
        method: 'POST',
        headers: {
          'X-Postmark-Server-Token': provider.key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          From: from,
          To: message.to,
          Subject: message.subject,
          TextBody: message.text,
          HtmlBody: message.html,
        }),
      });
      if (!response.ok) {
        const err = await response.text();
        return { sent: false, provider: 'postmark', error: err };
      }
      return { sent: true, provider: 'postmark' };
    }

    return { sent: false, provider: null, error: 'Unknown provider' };
  } catch (err) {
    return { sent: false, provider: provider.name, error: String(err) };
  }
}

/**
 * Returns true if an email provider is currently configured.
 * Use this to set accurate expectations in API responses.
 */
export function isEmailConfigured(): boolean {
  return detectProvider() !== null;
}
