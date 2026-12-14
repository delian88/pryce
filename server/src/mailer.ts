import nodemailer, { Transporter } from 'nodemailer';
import { getPool, isPostgresActive } from './db.js';

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

let cachedDbSmtp: SmtpConfig | null = null;

export async function loadSmtpFromDb(): Promise<SmtpConfig | null> {
  if (!isPostgresActive()) return cachedDbSmtp;
  try {
    const res = await getPool()!.query('SELECT value FROM site_settings WHERE key = $1', ['smtp']);
    if (res.rows.length > 0 && res.rows[0].value) {
      const v = res.rows[0].value;
      if (v.host && v.user && v.pass) {
        cachedDbSmtp = {
          host: String(v.host).trim(),
          port: Number(v.port || 587),
          user: String(v.user).trim(),
          pass: String(v.pass).trim(),
          from: String(v.from || 'info@gopryce.com').trim()
        };
        return cachedDbSmtp;
      }
    }
  } catch (err) {
    console.error('[Mailer] Error loading SMTP config from DB:', err);
  }
  return cachedDbSmtp;
}

export async function saveSmtpToDb(cfg: SmtpConfig): Promise<void> {
  cachedDbSmtp = cfg;
  if (!isPostgresActive()) return;
  await getPool()!.query(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('smtp', $1, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    [JSON.stringify(cfg)]
  );
}

export function getSmtpConfig(): SmtpConfig | null {
  const host = (process.env.SMTP_HOST || process.env.MAIL_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || process.env.MAIL_PORT || 587);
  const user = (
    process.env.SMTP_USER ||
    process.env.SMTP_USERNAME ||
    process.env.MAIL_USER ||
    process.env.POSTMARK_API_TOKEN ||
    process.env.POSTMARK_SERVER_TOKEN ||
    ''
  ).trim();
  const pass = (
    process.env.SMTP_PASS ||
    process.env.SMTP_PASSWORD ||
    process.env.MAIL_PASS ||
    process.env.POSTMARK_API_TOKEN ||
    process.env.POSTMARK_SERVER_TOKEN ||
    ''
  ).trim();
  const from = (
    process.env.SMTP_FROM ||
    process.env.MAIL_FROM ||
    process.env.ADMIN_EMAIL ||
    'info@gopryce.com'
  ).trim();

  if (host && user && pass) {
    return { host, port, user, pass, from };
  }
  return cachedDbSmtp;
}

export function isSmtpConfigured(): boolean {
  return getSmtpConfig() !== null;
}

function createTransporter(cfg: SmtpConfig): Transporter {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.port === 465,
    requireTLS: cfg.port === 587,
    auth: {
      user: cfg.user,
      pass: cfg.pass
    }
  });
}

async function recordEmailLog(entry: {
  recipient: string;
  subject: string;
  template: string;
  status: 'Sent' | 'Failed' | 'Skipped';
  errorMessage?: string;
}): Promise<void> {
  if (!isPostgresActive()) return;
  try {
    await getPool()!.query(
      `INSERT INTO email_logs (id, recipient, subject, template, status, error_message, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        `eml_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        entry.recipient,
        entry.subject,
        entry.template,
        entry.status,
        entry.errorMessage || null
      ]
    );
  } catch (err) {
    console.error('[Mailer] Failed to record email_logs row:', err);
  }
}

export async function verifySmtpConnection(): Promise<{ ok: boolean; host?: string; port?: number; error?: string }> {
  const cfg = getSmtpConfig();
  if (!cfg) {
    return { ok: false, error: 'SMTP is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS).' };
  }
  try {
    const transporter = createTransporter(cfg);
    await transporter.verify();
    return { ok: true, host: cfg.host, port: cfg.port };
  } catch (err: any) {
    return { ok: false, host: cfg.host, port: cfg.port, error: err?.message || 'SMTP verification failed' };
  }
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  template: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const cfg = getSmtpConfig();
  if (!cfg) {
    await recordEmailLog({
      recipient: opts.to,
      subject: opts.subject,
      template: opts.template,
      status: 'Skipped',
      errorMessage: 'SMTP env vars not configured'
    });
    return { ok: false, error: 'SMTP not configured' };
  }

  try {
    const transporter = createTransporter(cfg);
    const info = await transporter.sendMail({
      from: `"Pryce Intercontinental" <${cfg.from}>`,
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
      headers: {
        'X-PM-Message-Stream': process.env.POSTMARK_STREAM || 'outbound'
      }
    });
    await recordEmailLog({
      recipient: opts.to,
      subject: opts.subject,
      template: opts.template,
      status: 'Sent'
    });
    return { ok: true, messageId: info.messageId };
  } catch (err: any) {
    const msg = err?.message || 'Unknown SMTP error';
    console.error(`[Mailer] Error sending "${opts.subject}" to ${opts.to}:`, msg);
    await recordEmailLog({
      recipient: opts.to,
      subject: opts.subject,
      template: opts.template,
      status: 'Failed',
      errorMessage: msg
    });
    return { ok: false, error: msg };
  }
}

export async function sendOtpVerificationEmail(params: {
  to: string;
  contactName: string;
  companyName: string;
  otpCode: string;
}) {
  const subject = `${params.otpCode} is your Pryce verification code`;
  const text = `Hi ${params.contactName},\n\nThank you for registering ${params.companyName} on Pryce Intercontinental Services Ltd.\n\nYour 6-digit email verification code is: ${params.otpCode}\n\nThis code expires in 15 minutes. Enter it on the verification screen to activate your 7-day full-access trial.\n\nIf you did not request this, you can safely ignore this email.\n\n— Pryce Security & Onboarding`;
  const html = `
    <!doctype html>
    <html>
      <body style="margin:0;padding:24px;background-color:#f4f7fc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 10px 30px rgba(39,41,115,0.08);">
          <div style="background:linear-gradient(135deg,#1b1d52 0%,#272973 55%,#2563eb 100%);padding:32px 28px;color:#ffffff;text-align:center;">
            <div style="font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#7dd3fc;margin-bottom:8px;">
              Pryce Intercontinental Services Ltd
            </div>
            <h1 style="margin:0;font-size:24px;line-height:1.3;">Verify Your Work Email</h1>
            <p style="margin:8px 0 0;font-size:13px;color:#dbeafe;">One quick step to unlock your 7-day full-access workspace</p>
          </div>
          <div style="padding:32px 28px;">
            <p style="margin:0 0 14px;font-size:15px;">Hi <strong>${params.contactName}</strong>,</p>
            <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#475569;">
              Thanks for registering <strong>${params.companyName}</strong> on Pryce. Enter the 6-digit verification code below to confirm your email address and activate your 7-day trial across all 6 platform modules:
            </p>
            <div style="background:#f0f6ff;border:2px dashed #2563eb;border-radius:16px;padding:22px;text-align:center;margin:24px 0;">
              <div style="font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:1.5px;color:#1d4ed8;margin-bottom:8px;">
                Verification Code (Expires in 15 mins)
              </div>
              <div style="font-size:36px;font-weight:900;letter-spacing:10px;color:#272973;font-family:'Courier New',monospace;">
                ${params.otpCode}
              </div>
            </div>
            <p style="margin:0;font-size:12px;color:#64748b;line-height:1.6;">
              If you did not create a company account on <strong>gopryce.com</strong>, please ignore this email.
            </p>
          </div>
          <div style="background:#f8fafc;padding:18px 28px;border-top:1px solid #e2e8f0;text-align:center;font-size:11px;color:#94a3b8;">
            &copy; ${new Date().getFullYear()} Pryce Intercontinental Services Ltd · All-in-One Marketing, Sales &amp; ShotoraAI Platform
          </div>
        </div>
      </body>
    </html>
  `;
  return sendEmail({ to: params.to, subject, text, html, template: 'email_otp_verification' });
}

export async function sendWelcomeEmail(params: {
  to: string;
  contactName: string;
  companyName: string;
  trialEndsAt: string;
}) {
  const endDate = new Date(params.trialEndsAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  const subject = `Welcome to Pryce — ${params.companyName} 7-Day Full Trial Activated`;
  const text = `Hi ${params.contactName},\n\nWelcome to Pryce Intercontinental Services Ltd!\n\nYour company workspace for ${params.companyName} is live with 7 days of full access to all 6 subscription modules (ends ${endDate}).\n\nLog in to your dashboard anytime at https://gopryce.com/dashboard\n\n— Pryce Commercial Operations`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
      <div style="background: linear-gradient(135deg, #272973, #2563eb); padding: 28px; border-radius: 16px 16px 0 0; color: #ffffff;">
        <h1 style="margin: 0; font-size: 22px;">Welcome to Pryce Workspace</h1>
        <p style="margin: 8px 0 0; font-size: 13px; opacity: 0.9;">All-in-One Marketing, Sales &amp; Integrated ShotoraAI Platform</p>
      </div>
      <div style="padding: 28px; border: 1px solid #e2e8f0; border-top: 0; border-radius: 0 0 16px 16px;">
        <p>Hi <strong>${params.contactName}</strong>,</p>
        <p>Your company account for <strong>${params.companyName}</strong> has been created. You now have <strong>7-day full access</strong> to all 6 Pryce platform modules through <strong>${endDate}</strong>:</p>
        <ul style="line-height: 1.7; padding-left: 20px; font-size: 14px;">
          <li>Recruitment, Screening &amp; KYM Verification</li>
          <li>Brand &amp; Product Training (LMS)</li>
          <li>AI Marketing Tools Suite (Email, E-Brochures, AI Digital, AI Social, E-Flyers)</li>
          <li>CRM, Sales Performance &amp; Commission Banking</li>
          <li>Stock, Inventory &amp; Product Movement</li>
          <li>Integrated ShotoraAI Call Center (Phone, WhatsApp &amp; Web Chat)</li>
        </ul>
        <p style="margin-top: 24px;">
          <a href="https://gopryce.com/dashboard" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 999px; font-weight: bold; display: inline-block;">Open Your Dashboard</a>
        </p>
      </div>
    </div>
  `;
  return sendEmail({ to: params.to, subject, text, html, template: 'company_welcome' });
}

export async function sendSubscriptionActivatedEmail(params: {
  to: string;
  contactName: string;
  companyName: string;
  tier: string;
  billingCycle: string;
}) {
  const subject = `Pryce Subscription Active — ${params.companyName} (${params.tier.toUpperCase()})`;
  const text = `Hi ${params.contactName},\n\nYour Pryce ${params.tier.toUpperCase()} (${params.billingCycle}) subscription for ${params.companyName} is now active. All 6 platform modules are permanently unlocked.\n\nOpen your dashboard: https://gopryce.com/dashboard`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
      <div style="background: #272973; padding: 24px; border-radius: 16px 16px 0 0; color: #ffffff;">
        <h2 style="margin: 0;">Subscription Activated</h2>
      </div>
      <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: 0; border-radius: 0 0 16px 16px;">
        <p>Hi <strong>${params.contactName}</strong>,</p>
        <p>Your <strong>Pryce ${params.tier.toUpperCase()}</strong> (${params.billingCycle}) subscription for <strong>${params.companyName}</strong> is now active. All 6 platform modules are unlocked.</p>
        <p><a href="https://gopryce.com/dashboard" style="background: #2563eb; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-weight: bold; display: inline-block;">Go to Dashboard</a></p>
      </div>
    </div>
  `;
  return sendEmail({ to: params.to, subject, text, html, template: 'subscription_activated' });
}

export async function sendContactConfirmationEmail(params: {
  to: string;
  fullName: string;
  service: string;
}) {
  const subject = `We Received Your Inquiry — Pryce Intercontinental Services Ltd`;
  const text = `Hi ${params.fullName},\n\nThank you for contacting Pryce Intercontinental Services Ltd regarding ${params.service}. Our commercial director will respond within 24 hours.\n\n— Pryce Commercial Team`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b;">
      <div style="background: #272973; padding: 24px; border-radius: 16px 16px 0 0; color: #ffffff;">
        <h2 style="margin: 0;">Inquiry Received</h2>
      </div>
      <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: 0; border-radius: 0 0 16px 16px;">
        <p>Hi <strong>${params.fullName}</strong>,</p>
        <p>Thank you for reaching out to Pryce Intercontinental Services Ltd regarding <strong>${params.service}</strong>. A senior commercial strategist will get back to you within 24 hours.</p>
      </div>
    </div>
  `;
  return sendEmail({ to: params.to, subject, text, html, template: 'contact_confirmation' });
}

export async function sendMarketerWelcomeEmail(params: {
  to: string;
  fullName: string;
  companyName: string;
  portalRole: string;
  qrId: string;
  password: string;
  isResend?: boolean;
}) {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const subject = params.isResend
    ? `Your Portal Login Credentials — ${params.companyName} | Pryce`
    : `Welcome to ${params.companyName} on Pryce — Your Login & KYM Instructions`;

  const intro = params.isResend
    ? `Here are your portal login credentials for <strong>${esc(params.companyName)}</strong> on Pryce.`
    : `Welcome aboard! You have been onboarded to <strong>${esc(params.companyName)}</strong> on the Pryce platform. Use the login credentials below to sign in, update your profile, and submit your KYM verification documents.`;

  const text = `Hi ${params.fullName},\n\n${
    params.isResend
      ? `Here are your login credentials for ${params.companyName} on Pryce.`
      : `Welcome to ${params.companyName} on Pryce! Sign in to complete your profile and submit your KYM documents.`
  }\n\nPortal URL: https://gopryce.com/login\nEmail: ${params.to}\nPassword: ${params.password}\nAssigned Role: ${params.portalRole}\nMarketer ID: ${params.qrId}\n\nOnce logged in, open "My KYM & Verification" in the sidebar to upload your verification documents.`;

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 620px; margin: 0 auto; color: #1e293b; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #2563eb, #1e1b6e); padding: 28px; color: #ffffff;">
        <div style="font-size: 11px; letter-spacing: 1.4px; text-transform: uppercase; opacity: 0.85;">${esc(params.companyName)} · Pryce Workspace</div>
        <h2 style="margin: 8px 0 0; font-size: 22px; color: #ffffff;">${
          params.isResend ? 'Your Marketer Portal Login Credentials' : `Welcome to ${esc(params.companyName)}!`
        }</h2>
      </div>
      <div style="padding: 28px; font-size: 14px; line-height: 1.65;">
        <p style="margin-top: 0;">Hi <strong>${esc(params.fullName)}</strong>,</p>
        <p>${intro}</p>
        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 18px 20px; margin: 20px 0;">
          <div style="font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.8px; color: #2563eb; margin-bottom: 10px;">Your Portal Login Details</div>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr><td style="padding: 4px 0; color: #64748b; width: 130px;">Login URL:</td><td style="padding: 4px 0;"><strong>https://gopryce.com/login</strong></td></tr>
            <tr><td style="padding: 4px 0; color: #64748b;">Work Email:</td><td style="padding: 4px 0;"><strong>${esc(params.to)}</strong></td></tr>
            <tr><td style="padding: 4px 0; color: #64748b;">Password:</td><td style="padding: 4px 0; font-family: monospace; font-size: 14px;"><strong>${esc(params.password)}</strong></td></tr>
            <tr><td style="padding: 4px 0; color: #64748b;">Assigned Role:</td><td style="padding: 4px 0;"><strong>${esc(params.portalRole)}</strong></td></tr>
            <tr><td style="padding: 4px 0; color: #64748b;">Marketer QR ID:</td><td style="padding: 4px 0; font-family: monospace;"><strong>${esc(params.qrId)}</strong></td></tr>
          </table>
        </div>
        <p style="font-size: 13px; color: #475569;">After signing in, open <strong>My KYM &amp; Verification</strong> from the left sidebar to review your details and upload your Passport Photo, Government ID, Proof of Address, and Signed NDA.</p>
        <div style="margin: 24px 0 8px;">
          <a href="https://gopryce.com/login" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; font-weight: bold; padding: 12px 26px; border-radius: 999px;">Sign In to Your Portal</a>
        </div>
      </div>
      <div style="padding: 14px 28px; background: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8;">
        Sent automatically by ${esc(params.companyName)} via Pryce Intercontinental Services Ltd.
      </div>
    </div>
  `;
  return sendEmail({
    to: params.to,
    subject,
    text,
    html,
    template: params.isResend ? 'marketer_credentials_resend' : 'marketer_welcome'
  });
}
