import 'server-only';
import nodemailer from 'nodemailer';
import type { NotificationEmail } from './types';

function smtpSettings(): { user: string; pass: string } | null {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_APP_PASSWORD?.replace(/\s+/g, '');
  return user && pass ? { user, pass } : null;
}

export function isMailerConfigured(): boolean {
  return smtpSettings() !== null;
}

/** Sends one email through Gmail. Does nothing when SMTP_USER or SMTP_APP_PASSWORD is missing. */
export async function sendMail(mail: NotificationEmail): Promise<void> {
  const settings = smtpSettings();
  if (!settings) return;
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: settings,
  });
  await transport.sendMail({
    from: { name: 'ZoxBT Blogfolio', address: settings.user },
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
  });
}
