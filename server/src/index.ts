import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPool, initDatabase, isPostgresActive } from './db.js';
import { TenantStore, RECORD_KINDS, REQUIRED_FIELDS, RecordKind, PERMISSIONS, KIND_PERMISSIONS, EmployeeContext } from './tenantStore.js';
import { createLogger, describeError, logLevelName, maskEmail, requestLogger } from './logger.js';
import {
  AdminStore,
  AdminUserRecord,
  createAdminToken,
  verifyAdminToken
} from './adminStore.js';
import {
  getSmtpConfig,
  isSmtpConfigured,
  loadSmtpFromDb,
  saveSmtpToDb,
  sendContactConfirmationEmail,
  sendMarketerWelcomeEmail,
  sendEmail,
  sendOtpVerificationEmail,
  sendSubscriptionActivatedEmail,
  sendWelcomeEmail,
  verifySmtpConnection
} from './mailer.js';
import {
  ALL_MODULES,
  CompanyRecord,
  CompanyStore,
  ModuleId,
  computeAccessState,
  createAuthToken,
  hashPassword,
  sanitizeCompany,
  verifyAuthToken,
  verifyPassword
} from './auth.js';
import {
  getActiveShotoraCreds,
  getPublicShotoraConfig,
  getShotoraConfig,
  loadShotoraConfigFromDb,
  saveShotoraConfigToDb,
  shotoraRequest,
  verifyShotoraSignature
} from './shotora.js';
import { PrdStore, calcVatKobo, PARTNER_DEFINITIONS } from './prdStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const log = createLogger('Server');

app.use(requestLogger);

// SEC-14: Security headers on every response
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// SEC-10: Sliding-window rate limiter helper
const rateBuckets = new Map<string, number[]>();
function rateLimit(bucket: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${bucket}:${getClientIp(req)}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({ success: false, message: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    hits.push(now);
    rateBuckets.set(key, hits);
    next();
  };
}

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({
  limit: '15mb',
  verify: (req: Request & { rawBody?: string }, _res, buf) => {
    req.rawBody = buf.toString('utf8');
  }
}));

// Fallback directory when DATABASE_URL is not set
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '../data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');
if (!fs.existsSync(SUBMISSIONS_FILE)) {
  fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify([], null, 2), 'utf-8');
}
const companyStore = new CompanyStore(DATA_DIR);
const adminStore = new AdminStore(DATA_DIR);
const tenantStore = new TenantStore(DATA_DIR);
const prdStore = new PrdStore(DATA_DIR);

interface AuthenticatedRequest extends Request {
  company?: CompanyRecord;
  admin?: AdminUserRecord;
  employee?: EmployeeContext;
  permissions?: string[];
}

/** Company owners hold every permission; employees only what their role grants. */
function hasPermission(req: AuthenticatedRequest, anyOf: string[]): boolean {
  if (!req.employee) return true;
  if (anyOf.length === 0) return false;
  return anyOf.some((p) => (req.permissions || []).includes(p));
}

function denyPermission(res: Response, anyOf: string[]): void {
  res.status(403).json({
    success: false,
    code: 'PERMISSION_DENIED',
    message: anyOf.length
      ? `Your role does not allow this action (requires: ${anyOf.join(' or ')}).`
      : 'Only the company owner can do this.'
  });
}

function requirePermission(...anyOf: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (hasPermission(req, anyOf)) {
      next();
      return;
    }
    denyPermission(res, anyOf);
  };
}

function identityPayload(req: AuthenticatedRequest) {
  return {
    permissions: req.permissions || [...PERMISSIONS],
    employee: req.employee
      ? { id: req.employee.id, name: req.employee.name, email: req.employee.email, role: req.employee.role }
      : null
  };
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string') return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ success: false, message: 'Admin authentication required.' });
      return;
    }
    const verified = verifyAdminToken(token);
    if (!verified) {
      res.status(401).json({ success: false, message: 'Admin session expired or invalid.' });
      return;
    }
    const admin = await adminStore.findAdminById(verified.sub);
    if (!admin) {
      res.status(401).json({ success: false, message: 'Admin account not found.' });
      return;
    }
    req.admin = admin;
    next();
  } catch (err) {
    console.error('[AdminAuth] Error:', err);
    res.status(500).json({ success: false, message: 'Internal admin auth error.' });
  }
}

async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
      return;
    }
    const verified = verifyAuthToken(token);
    if (!verified) {
      res.status(401).json({ success: false, message: 'Session expired or invalid. Please log in again.' });
      return;
    }
    const company = await companyStore.findById(verified.sub);
    if (!company) {
      res.status(401).json({ success: false, message: 'Company account not found.' });
      return;
    }
    req.company = company;
    if (verified.emp) {
      const ctx = await tenantStore.resolveEmployee(company.id, verified.emp);
      if (!ctx) {
        res.status(401).json({ success: false, message: 'Your employee access has been revoked. Please contact your company admin.' });
        return;
      }
      req.employee = ctx;
      req.permissions = ctx.permissions;
    } else {
      req.permissions = [...PERMISSIONS];
    }
    next();
  } catch (err) {
    console.error('[Auth] Error verifying session:', err);
    res.status(500).json({ success: false, message: 'Internal authentication error.' });
  }
}

async function saveSubmission(type: string, data: Record<string, unknown>) {
  const id = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const timestamp = new Date().toISOString();
  const item = { id, type, timestamp, ...data };

  if (isPostgresActive()) {
    try {
      await getPool()!.query(
        'INSERT INTO submissions (id, type, payload, created_at) VALUES ($1, $2, $3, $4)',
        [id, type, JSON.stringify(data), timestamp]
      );
      return item;
    } catch (err) {
      console.error('[DB] Error saving submission to PostgreSQL:', err);
    }
  }

  try {
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
    const list = JSON.parse(raw);
    list.unshift(item);
    fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');
    return item;
  } catch (err) {
    console.error('Error saving submission:', err);
    return null;
  }
}

// Schemas
const contactSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
  company: z.string().optional(),
  service: z.string().default('General Inquiry'),
  message: z.string().min(5, 'Message must be at least 5 characters')
});

const evaluationSchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  workEmail: z.string().email('Valid work email required'),
  companyName: z.string().min(2, 'Company name is required'),
  teamSize: z.string().optional(),
  primaryFocus: z.enum([
    'Marketing-Led Growth',
    'Commercial Precision & Sales Reps',
    'Omnichannel CX & Retention',
    'Commercial & CX Consulting',
    'Integrated B2B & B2C Sales'
  ]),
  notes: z.string().optional()
});

const subscribeSchema = z.object({
  fullName: z.string().min(2, 'Name is required'),
  workEmail: z.string().email('Valid work email required'),
  companyName: z.string().min(2, 'Company name is required'),
  subscriptionTier: z.string().default('Pryce Scale (6–25 Marketers)'),
  billingCycle: z.enum(['weekly', 'monthly', 'annual']).default('monthly'),
  marketerCount: z.string().optional(),
  primaryFocus: z.string().optional(),
  notes: z.string().optional()
});

const newsletterSchema = z.object({
  email: z.string().email('Invalid email address')
});

const registerSchema = z.object({
  companyName: z.string().min(2, 'Company name must be at least 2 characters'),
  contactName: z.string().min(2, 'Contact full name is required'),
  email: z.string().email('Valid work email is required'),
  phone: z.string().optional(),
  industry: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters')
});

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required')
});

const activateSubscriptionSchema = z.object({
  tier: z.enum(['growth', 'scale', 'enterprise']),
  billingCycle: z.enum(['weekly', 'monthly', 'annual']).default('monthly')
});

// Routes
app.get('/api/health', async (_req: Request, res: Response) => {
  let tables: string[] = [];
  if (isPostgresActive()) {
    try {
      const tRes = await getPool()!.query(
        "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name"
      );
      tables = tRes.rows.map((r: any) => r.table_name);
    } catch {
      tables = [];
    }
  }
  res.json({
    status: 'online',
    company: 'Pryce Intercontinental Services Ltd',
    tagline: 'All-in-One Marketing, Sales & ShotoraAI Subscription Platform',
    database: isPostgresActive() ? 'postgresql' : 'json',
    tablesCount: tables.length,
    tables,
    smtpConfigured: isSmtpConfigured(),
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/info', (_req: Request, res: Response) => {
  res.json({
    companyName: 'Pryce Intercontinental Services Ltd',
    shortName: 'Pryce',
    tagline: 'All-in-One Marketing, Sales & Integrated ShotoraAI Subscription Platform',
    about:
      'Pryce Intercontinental Services Ltd (Pryce) is a full-stack Marketing-as-a-Service (MaaS) and commercial execution platform providing KYM-vetted marketers, brand & CRM training, AI marketing tools, commercial ERP, and integrated ShotoraAI omnichannel customer care under one subscription.',
    pillars: [
      '1. Recruitment & Screening of Marketers',
      '2. Background Check & KYM (Know Your Marketer) with QR Digital ID',
      '3. Brand & Product Training for Marketers',
      '4. AI-Powered Marketing Tools Suite (Email, E-Brochures, AI Digital Marketing Engine, AI Social Media, E-Flyers)',
      '5. Administrative & ERP Tools (CRM, Commission Management & Payout Banking, Sales & Staff Performance Reports, Stock & Inventory, Product Movement)',
      '6. Integrated Third-Party AI Call Center (Powered by ShotoraAI: Phone Number, WhatsApp Business, Web Chat)'
    ],
    tiers: ['Pryce Growth (1-5 Marketers)', 'Pryce Scale (6-25 Marketers)', 'Pryce Enterprise (25+ Marketers)'],
    contactDetails: {
      email: 'info@pryceintercontinental.com',
      contactPhone: '+1 (800) 582-7923',
      headquarters: 'Intercontinental Business Gateway, Prime Tower Suite 400',
      operatingHours: '24/7 Integrated ShotoraAI & Commercial Operations Coverage'
    }
  });
});

app.post('/api/contact', async (req: Request, res: Response): Promise<void> => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = await saveSubmission('contact', parsed.data);
  sendContactConfirmationEmail({
    to: parsed.data.email,
    fullName: parsed.data.fullName,
    service: parsed.data.service
  }).catch(() => {});
  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out to Pryce. Our commercial director will contact you within 24 hours.',
    submissionId: saved?.id
  });
});

app.post('/api/subscribe', async (req: Request, res: Response): Promise<void> => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = await saveSubmission('subscription', parsed.data);
  res.status(201).json({
    success: true,
    message: 'Your Pryce subscription proposal request has been received. Our commercial director will contact you within 24 hours.',
    submissionId: saved?.id
  });
});

app.post('/api/evaluation', async (req: Request, res: Response): Promise<void> => {
  const parsed = evaluationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = await saveSubmission('evaluation', parsed.data);
  res.status(201).json({
    success: true,
    message: 'Your Free Commercial & CX Evaluation request has been received. Our solutions team is generating your tailored operational blueprint.',
    submissionId: saved?.id
  });
});

app.post('/api/newsletter', async (req: Request, res: Response): Promise<void> => {
  const parsed = newsletterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = await saveSubmission('newsletter', parsed.data);
  res.status(200).json({
    success: true,
    message: 'Successfully subscribed to Pryce Strategic Insights.',
    submissionId: saved?.id
  });
});

// Auth & Company Dashboard Routes (7-day full trial -> 2 modules until subscribed)
app.post('/api/auth/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid registration details',
        errors: parsed.error.flatten()
      });
      return;
    }

    const existing = await companyStore.findByEmail(parsed.data.email);
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'A company account with this email already exists. Please log in.'
      });
      return;
    }

    const { company, otpCode } = await companyStore.create(parsed.data);

    await saveSubmission('company_registration', {
      companyId: company.id,
      companyName: company.companyName,
      contactName: company.contactName,
      email: company.email,
      industry: company.industry
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: company.email,
      action: 'COMPANY_REGISTERED_OTP_SENT',
      target: company.companyName,
      details: { companyId: company.id, industry: company.industry },
      ipAddress: getClientIp(req)
    });

    const emailResult = await sendOtpVerificationEmail({
      to: company.email,
      contactName: company.contactName,
      companyName: company.companyName,
      otpCode
    });

    res.status(201).json({
      success: true,
      requiresVerification: true,
      email: company.email,
      companyName: company.companyName,
      emailSent: emailResult.ok,
      message: emailResult.ok
        ? `We sent a 6-digit verification code to ${company.email}. Enter it below to verify your account.`
        : `Account created! Enter the 6-digit verification code sent to ${company.email}.`
    });
  } catch (err) {
    console.error('[Register] Error:', err);
    res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/verify-otp', async (req: Request, res: Response): Promise<void> => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const otp = String(req.body?.otp || '').trim();
    if (!email || !/^\d{6}$/.test(otp)) {
      res.status(400).json({ success: false, message: 'Please enter a valid 6-digit verification code.' });
      return;
    }

    const result = await companyStore.verifyEmailOtp(email, otp);
    if (!result.ok || !result.company) {
      await adminStore.logAudit({
        actorType: 'company',
        actorEmail: email,
        action: 'EMAIL_OTP_FAILED',
        target: email,
        details: { reason: result.reason },
        ipAddress: getClientIp(req)
      });
      res.status(400).json({ success: false, message: result.reason || 'Verification failed.' });
      return;
    }

    const company = result.company;
    const token = createAuthToken(company.id, company.email);
    const access = computeAccessState(company);

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: company.email,
      action: 'EMAIL_VERIFIED',
      target: company.companyName,
      details: { companyId: company.id },
      ipAddress: getClientIp(req)
    });

    // Send branded HTML Welcome Email upon OTP verification
    sendWelcomeEmail({
      to: company.email,
      contactName: company.contactName,
      companyName: company.companyName,
      trialEndsAt: company.trialEndsAt
    }).catch(() => {});

    res.json({
      success: true,
      message: 'Email verified! Your 7-day full-access trial is active and your welcome email has been sent.',
      token,
      company: sanitizeCompany(company),
      access
    });
  } catch (err) {
    console.error('[VerifyOTP] Error:', err);
    res.status(500).json({ success: false, message: 'Could not verify code. Please try again.' });
  }
});

app.post('/api/auth/resend-otp', async (req: Request, res: Response): Promise<void> => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email) {
      res.status(400).json({ success: false, message: 'Email address is required.' });
      return;
    }

    const result = await companyStore.regenerateEmailOtp(email);
    if (!result.ok || !result.company || !result.otpCode) {
      res.status(400).json({ success: false, message: result.reason || 'Unable to resend OTP.' });
      return;
    }

    const emailResult = await sendOtpVerificationEmail({
      to: result.company.email,
      contactName: result.company.contactName,
      companyName: result.company.companyName,
      otpCode: result.otpCode
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: result.company.email,
      action: 'EMAIL_OTP_RESENT',
      target: result.company.companyName,
      details: { emailSent: emailResult.ok },
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      message: `A fresh 6-digit verification code has been sent to ${result.company.email}.`
    });
  } catch (err) {
    console.error('[ResendOTP] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to resend verification code.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid login credentials'
      });
      return;
    }

    const company = await companyStore.findByEmail(parsed.data.email);
    if (!company) {
      // Employee login (created by a company owner in Business Settings → Employees)
      const empLogin = await tenantStore.findEmployeeLoginByEmail(parsed.data.email);
      if (empLogin) {
        if (!verifyPassword(parsed.data.password, empLogin.passwordHash)) {
          await adminStore.logAudit({
            actorType: 'company',
            actorEmail: empLogin.email,
            action: 'EMPLOYEE_LOGIN_FAILED',
            target: 'Company Portal',
            details: { reason: 'Incorrect password' },
            ipAddress: getClientIp(req)
          });
          res.status(401).json({ success: false, message: 'Incorrect password. Please try again.' });
          return;
        }
        const ownerCompany = await companyStore.findById(empLogin.companyId);
        const ctx = ownerCompany ? await tenantStore.resolveEmployee(empLogin.companyId, empLogin.id) : null;
        if (!ownerCompany || !ctx) {
          res.status(403).json({ success: false, message: 'Your employee access is disabled. Please contact your company admin.' });
          return;
        }
        const empToken = createAuthToken(ownerCompany.id, empLogin.email, empLogin.id);
        await tenantStore.touchEmployeeLogin(empLogin.id);
        await adminStore.logAudit({
          actorType: 'company',
          actorEmail: empLogin.email,
          action: 'EMPLOYEE_LOGIN_SUCCESS',
          target: ownerCompany.companyName,
          details: { role: ctx.role },
          ipAddress: getClientIp(req)
        });
        res.json({
          success: true,
          token: empToken,
          company: sanitizeCompany(ownerCompany),
          access: computeAccessState(ownerCompany),
          permissions: ctx.permissions,
          employee: { id: ctx.id, name: ctx.name, email: ctx.email, role: ctx.role }
        });
        return;
      }
      log.warn(
        `Company login failed: no company account for ${maskEmail(parsed.data.email)} ` +
          `(storage: ${isPostgresActive() ? 'PostgreSQL' : 'JSON'}). Admins must use /admin/login.`
      );
      await adminStore.logAudit({
        actorType: 'company',
        actorEmail: parsed.data.email,
        action: 'USER_LOGIN_FAILED',
        target: 'Company Portal',
        details: { reason: 'Account not found' },
        ipAddress: getClientIp(req)
      });
      res.status(401).json({
        success: false,
        message: 'No company account found for this email. Please register your company first.'
      });
      return;
    }
    if (!verifyPassword(parsed.data.password, company.passwordHash)) {
      log.warn(`Company login failed: wrong password for ${maskEmail(company.email)}`);
      await adminStore.logAudit({
        actorType: 'company',
        actorEmail: company.email,
        action: 'USER_LOGIN_FAILED',
        target: company.companyName,
        details: { reason: 'Incorrect password' },
        ipAddress: getClientIp(req)
      });
      res.status(401).json({
        success: false,
        message: 'Incorrect password. Please try again.'
      });
      return;
    }

    if (company.emailVerified === false) {
      res.status(403).json({
        success: false,
        requiresVerification: true,
        email: company.email,
        message: 'Please verify your email with the 6-digit OTP sent to your inbox.'
      });
      return;
    }

    const token = createAuthToken(company.id, company.email);
    const access = computeAccessState(company);

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: company.email,
      action: 'USER_LOGIN_SUCCESS',
      target: company.companyName,
      details: { status: access.effectiveStatus, unlockedModules: access.unlockedModules.length },
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      token,
      company: sanitizeCompany(company),
      access,
      permissions: [...PERMISSIONS],
      employee: null
    });
  } catch (err) {
    console.error('[Login] Error:', err);
    res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const company = req.company!;
  const access = computeAccessState(company);
  res.json({
    success: true,
    company: sanitizeCompany(company),
    access,
    ...identityPayload(req)
  });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  await adminStore.logAudit({
    actorType: 'company',
    actorEmail: req.employee?.email || req.company!.email,
    action: 'USER_LOGOUT',
    target: req.company!.companyName,
    ipAddress: getClientIp(req)
  });
  res.json({ success: true, message: 'Signed out successfully.' });
});

app.post('/api/dashboard/subscribe', requireAuth, requirePermission('Manage billing'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const parsed = activateSubscriptionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Please select a valid subscription tier and billing cycle.'
      });
      return;
    }

    const updated = await companyStore.activateSubscription(
      req.company!.id,
      parsed.data.tier,
      parsed.data.billingCycle
    );

    if (!updated) {
      res.status(404).json({ success: false, message: 'Company not found.' });
      return;
    }

    await saveSubmission('subscription_activated', {
      companyId: updated.id,
      companyName: updated.companyName,
      email: updated.email,
      tier: parsed.data.tier,
      billingCycle: parsed.data.billingCycle
    });

    const packages = await adminStore.listPackages();
    const matchedPkg = packages.find((p) => p.slug === parsed.data.tier);
    const amount = matchedPkg
      ? parsed.data.billingCycle === 'weekly'
        ? matchedPkg.weeklyPrice
        : parsed.data.billingCycle === 'annual'
          ? matchedPkg.annualPrice
          : matchedPkg.monthlyPrice
      : 0;

    await adminStore.createPayment({
      companyId: updated.id,
      companyName: updated.companyName,
      tier: parsed.data.tier,
      billingCycle: parsed.data.billingCycle,
      amount,
      currency: matchedPkg?.currency || (await adminStore.getSiteSettings()).defaultCurrency || 'NGN',
      status: 'Paid',
      method: 'Self-Service Subscription'
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: updated.email,
      action: 'SUBSCRIPTION_ACTIVATED',
      target: updated.companyName,
      details: { tier: parsed.data.tier, billingCycle: parsed.data.billingCycle, amount },
      ipAddress: getClientIp(req)
    });

    sendSubscriptionActivatedEmail({
      to: updated.email,
      contactName: updated.contactName,
      companyName: updated.companyName,
      tier: parsed.data.tier,
      billingCycle: parsed.data.billingCycle
    }).catch(() => {});

    res.json({
      success: true,
      message: `Subscription activated on Pryce ${parsed.data.tier.toUpperCase()} (${parsed.data.billingCycle}). All 6 modules are now unlocked.`,
      company: sanitizeCompany(updated),
      access: computeAccessState(updated)
    });
  } catch (err) {
    console.error('[Subscribe] Error:', err);
    res.status(500).json({ success: false, message: 'Could not activate subscription.' });
  }
});

app.post('/api/dashboard/workspace/:moduleId', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const moduleId = req.params.moduleId as ModuleId;
    if (!ALL_MODULES.includes(moduleId)) {
      res.status(400).json({ success: false, message: 'Unknown module.' });
      return;
    }

    const modulePermission: Record<string, string> = {
      'recruitment-kym': 'Manage marketers',
      'brand-training': 'Manage marketers',
      'crm-erp': 'Manage CRM & leads',
      'marketing-tools': 'Manage campaigns',
      'inventory-movement': 'Manage inventory',
      'shotora-ai': 'Handle enquiries'
    };
    if (!hasPermission(req, [modulePermission[moduleId] || 'Manage settings'])) {
      denyPermission(res, [modulePermission[moduleId] || 'Manage settings']);
      return;
    }

    const access = computeAccessState(req.company!);
    if (!access.unlockedModules.includes(moduleId)) {
      res.status(403).json({
        success: false,
        code: 'MODULE_LOCKED',
        message: 'Your 7-day trial has ended. Subscribe to unlock this module.',
        access
      });
      return;
    }

    const updated = await companyStore.addWorkspaceRecord(req.company!, moduleId, req.body || {});
    res.status(201).json({
      success: true,
      company: updated ? sanitizeCompany(updated) : null,
      access: updated ? computeAccessState(updated) : access
    });
  } catch (err) {
    console.error('[Workspace] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to save workspace record.' });
  }
});

// ---------------------------------------------------------------------------
// Business / Tenant Dashboard: overview, business settings & tenant records
// ---------------------------------------------------------------------------
function parseRecordKind(raw: unknown): RecordKind | null {
  const k = String(raw);
  return (RECORD_KINDS as readonly string[]).includes(k) ? (k as RecordKind) : null;
}

function cleanRecordData(input: unknown, kind?: RecordKind): Record<string, any> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out: Record<string, any> = {};
  const isCollateral = kind === 'collateral';
  const isSocialPost = kind === 'social_post';
  const isAiContent = kind === 'ai_content';
  const isMarketerKym = kind === 'marketer_kym';
  const isTrainingCourse = kind === 'training_course';
  for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(key)) continue;
    if (typeof value === 'string') {
      const limit =
        (isCollateral && ['logoUrl', 'bgImage'].includes(key)) ||
        (isSocialPost && key === 'videoUrl') ||
        (isAiContent && key === 'imageUrl') ||
        (isMarketerKym && ['passportPhoto', 'govIdDoc', 'proofOfAddressDoc', 'signedNdaDoc'].includes(key)) ||
        (isTrainingCourse && key === 'materialUrl')
          ? 1_200_000
          : (isAiContent && key === 'output') || (isTrainingCourse && key === 'content')
          ? 20_000
          : 2000;
      out[key] = value.slice(0, limit);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      out[key] = value;
    } else if (Array.isArray(value)) {
      if ((isCollateral && key === 'images') || (isSocialPost && key === 'media')) {
        out[key] = value
          .filter((v) => v && typeof v === 'object')
          .slice(0, 12)
          .map((v: any) => ({
            id: String(v.id || '').slice(0, 50),
            type: v.type === 'video' ? 'video' : 'image',
            src: String(v.src || '').slice(0, 1_200_000),
            caption: String(v.caption || '').slice(0, 200)
          }))
          .filter((v) => Boolean(v.src));
      } else if (isCollateral && key === 'extraTexts') {
        out[key] = value
          .filter((v) => v && typeof v === 'object')
          .slice(0, 20)
          .map((v: any) => ({
            id: String(v.id || '').slice(0, 50),
            text: String(v.text || '').slice(0, 500),
            size: Number(v.size) || 16,
            color: String(v.color || '#ffffff').slice(0, 30),
            bg: String(v.bg || '').slice(0, 30),
            bold: Boolean(v.bold),
            italic: Boolean(v.italic),
            uppercase: Boolean(v.uppercase),
            align: ['left', 'center', 'right'].includes(v.align) ? v.align : 'left'
          }));
      } else if (isTrainingCourse && key === 'quiz') {
        out[key] = value
          .filter((v) => v && typeof v === 'object')
          .slice(0, 30)
          .map((v: any) => ({
            id: String(v.id || '').slice(0, 50),
            question: String(v.question || '').slice(0, 500),
            options: Array.isArray(v.options)
              ? v.options.slice(0, 4).map((o: any) => String(o || '').slice(0, 250))
              : ['', '', '', ''],
            correctIndex: Math.min(3, Math.max(0, Number(v.correctIndex) || 0))
          }))
          .filter((v) => Boolean(v.question));
      } else {
        out[key] = value
          .filter((v) => typeof v === 'string')
          .slice(0, 50)
          .map((v) => String(v).slice(0, 100));
      }
    }
  }
  return out;
}

app.get('/api/tenant/overview', requireAuth, requirePermission('View dashboard'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const access = computeAccessState(req.company!);
    const overview = await tenantStore.buildOverview(req.company!, access);
    res.json({ success: true, overview });
  } catch (err) {
    console.error('[TenantOverview] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to load dashboard overview.' });
  }
});

app.get('/api/tenant/profile', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const profile = await tenantStore.getProfile(req.company!.id);
    res.json({ success: true, profile });
  } catch (err) {
    console.error('[TenantProfile] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to load business profile.' });
  }
});

app.put('/api/tenant/profile', requireAuth, requirePermission('Manage settings', 'Manage billing'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const body = req.body || {};
    if (body.billing && !hasPermission(req, ['Manage billing'])) {
      denyPermission(res, ['Manage billing']);
      return;
    }
    if (Object.keys(body).some((k) => k !== 'billing') && !hasPermission(req, ['Manage settings'])) {
      denyPermission(res, ['Manage settings']);
      return;
    }
    if (typeof body.logoUrl === 'string' && body.logoUrl.length > 1_500_000) {
      res.status(400).json({ success: false, message: 'Logo is too large. Please upload an image under 1 MB.' });
      return;
    }
    const profile = await tenantStore.saveProfile(req.company!.id, body);
    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.company!.email,
      action: 'BUSINESS_PROFILE_UPDATED',
      target: req.company!.companyName,
      details: { fields: Object.keys(body) },
      ipAddress: getClientIp(req)
    });
    res.json({ success: true, profile });
  } catch (err) {
    console.error('[TenantProfile] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to save business profile.' });
  }
});

function assertKindPermission(req: AuthenticatedRequest, res: Response, kind: RecordKind, mode: 'read' | 'write'): boolean {
  const needed = KIND_PERMISSIONS[kind][mode];
  if (hasPermission(req, needed)) return true;
  denyPermission(res, needed);
  return false;
}

/** Prevent privilege escalation: employees may only assign roles/permissions within their own permissions. */
async function canAssignRole(req: AuthenticatedRequest, roleName: string, extraPerms: string[] = []): Promise<boolean> {
  if (!req.employee) return true;
  const mine = new Set(req.permissions || []);
  if (extraPerms.some((p) => !mine.has(p))) return false;
  if (!roleName) return true;
  const granted = await tenantStore.permissionsForRole(req.company!.id, roleName);
  return granted.every((p) => mine.has(p));
}

/** Create / update / remove the employee's sign-in credentials alongside their record. */
async function syncEmployeeLogin(
  req: AuthenticatedRequest,
  res: Response,
  recordId: string | null,
  data: Record<string, any>,
  password: string
): Promise<{ ok: boolean; id?: string }> {
  const email = String(data.email || '').trim().toLowerCase();
  if (password && password.length < 8) {
    res.status(400).json({ success: false, message: 'Employee password must be at least 8 characters.' });
    return { ok: false };
  }
  if (password && !email) {
    res.status(400).json({ success: false, message: 'An email address is required to give an employee a login.' });
    return { ok: false };
  }
  if (email) {
    const ownerClash = await companyStore.findByEmail(email);
    const loginClash = await tenantStore.findEmployeeLoginByEmail(email);
    if ((ownerClash && ownerClash.id !== req.company!.id) || ownerClash?.email === email || (loginClash && loginClash.id !== recordId)) {
      res.status(409).json({ success: false, message: 'That email is already used by another account.' });
      return { ok: false };
    }
  }
  return { ok: true };
}

app.post('/api/tenant/roles/seed-defaults', requireAuth, requirePermission('Manage employees', 'Manage settings'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (req.employee) {
      res.status(403).json({ success: false, message: 'Only the company owner can restore all default system roles.' });
      return;
    }
    const records = await tenantStore.ensureDefaultRoles(req.company!.id, true);
    res.json({ success: true, records, message: 'Default roles and permissions restored.' });
  } catch (err) {
    console.error('[SeedRoles] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to restore default roles.' });
  }
});

app.get('/api/tenant/records/:kind', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const kind = parseRecordKind(req.params.kind);
  if (!kind) {
    res.status(400).json({ success: false, message: 'Unknown record type.' });
    return;
  }
  if (!assertKindPermission(req, res, kind, 'read')) return;
  try {
    const records =
      kind === 'role'
        ? await tenantStore.ensureDefaultRoles(req.company!.id)
        : await tenantStore.listRecords(req.company!.id, kind);
    res.json({ success: true, records });
  } catch (err) {
    console.error('[TenantRecords] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to load records.' });
  }
});

app.post('/api/tenant/records/:kind', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const kind = parseRecordKind(req.params.kind);
  if (!kind) {
    res.status(400).json({ success: false, message: 'Unknown record type.' });
    return;
  }
  if (!assertKindPermission(req, res, kind, 'write')) return;
  const password = kind === 'employee' && typeof req.body?.password === 'string' ? req.body.password : '';
  const data = cleanRecordData(kind === 'employee' ? { ...req.body, password: undefined } : req.body, kind);
  if (!data) {
    res.status(400).json({ success: false, message: 'Invalid record data.' });
    return;
  }
  const missing = REQUIRED_FIELDS[kind].filter((f) => data[f] === undefined || String(data[f]).trim() === '');
  if (missing.length) {
    res.status(400).json({ success: false, message: `Missing required field(s): ${missing.join(', ')}.` });
    return;
  }
  try {
    if (kind === 'role' && req.employee) {
      const requested: string[] = Array.isArray(data.permissions) ? data.permissions : [];
      if (requested.some((p) => !(req.permissions || []).includes(p))) {
        denyPermission(res, ['permissions you hold yourself']);
        return;
      }
    }
    if (kind === 'employee') {
      const extra: string[] = Array.isArray(data.extraPermissions) ? data.extraPermissions : [];
      if (!(await canAssignRole(req, String(data.role || ''), extra))) {
        denyPermission(res, ['a role and permissions within your own permissions']);
        return;
      }
      const check = await syncEmployeeLogin(req, res, null, data, password);
      if (!check.ok) return;
      if (password) data.loginEnabled = true;
    }
    const record = await tenantStore.createRecord(req.company!.id, kind, data);
    if (kind === 'employee' && password) {
      await tenantStore.setEmployeeLogin(req.company!.id, record.id, String(data.email), hashPassword(password));
      await adminStore.logAudit({
        actorType: 'company',
        actorEmail: req.employee?.email || req.company!.email,
        action: 'EMPLOYEE_LOGIN_CREATED',
        target: String(data.email),
        details: { role: data.role },
        ipAddress: getClientIp(req)
      });
    }
    res.status(201).json({ success: true, record });
  } catch (err) {
    console.error('[TenantRecords] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to save record.' });
  }
});

app.put('/api/tenant/records/:kind/:id', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const kind = parseRecordKind(req.params.kind);
  if (!kind) {
    res.status(400).json({ success: false, message: 'Invalid request.' });
    return;
  }
  if (!assertKindPermission(req, res, kind, 'write')) return;
  const password = kind === 'employee' && typeof req.body?.password === 'string' ? req.body.password : '';
  const data = cleanRecordData(kind === 'employee' ? { ...req.body, password: undefined } : req.body, kind);
  if (!data) {
    res.status(400).json({ success: false, message: 'Invalid request.' });
    return;
  }
  const missing = REQUIRED_FIELDS[kind].filter((f) => data[f] === undefined || String(data[f]).trim() === '');
  if (missing.length) {
    res.status(400).json({ success: false, message: `Missing required field(s): ${missing.join(', ')}.` });
    return;
  }
  try {
    const recordId = String(req.params.id);
    if (kind === 'role' && req.employee) {
      const requested: string[] = Array.isArray(data.permissions) ? data.permissions : [];
      if (requested.some((p) => !(req.permissions || []).includes(p))) {
        denyPermission(res, ['permissions you hold yourself']);
        return;
      }
    }
    if (kind === 'employee') {
      const extra: string[] = Array.isArray(data.extraPermissions) ? data.extraPermissions : [];
      if (!(await canAssignRole(req, String(data.role || ''), extra))) {
        denyPermission(res, ['a role and permissions within your own permissions']);
        return;
      }
      const check = await syncEmployeeLogin(req, res, recordId, data, password);
      if (!check.ok) return;
      const hadLogin = await tenantStore.hasEmployeeLogin(recordId);
      if (password || hadLogin) data.loginEnabled = true;
    }
    const record = await tenantStore.updateRecord(req.company!.id, kind, recordId, data);
    if (!record) {
      res.status(404).json({ success: false, message: 'Record not found.' });
      return;
    }
    if (kind === 'employee' && data.loginEnabled && data.email) {
      await tenantStore.setEmployeeLogin(
        req.company!.id,
        recordId,
        String(data.email),
        password ? hashPassword(password) : undefined
      );
    }
    res.json({ success: true, record });
  } catch (err) {
    console.error('[TenantRecords] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to update record.' });
  }
});

app.delete('/api/tenant/records/:kind/:id', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const kind = parseRecordKind(req.params.kind);
  if (!kind) {
    res.status(400).json({ success: false, message: 'Unknown record type.' });
    return;
  }
  if (!assertKindPermission(req, res, kind, 'write')) return;
  try {
    const recordId = String(req.params.id);
    if (kind === 'employee' && req.employee?.id === recordId) {
      res.status(400).json({ success: false, message: 'You cannot delete your own employee account.' });
      return;
    }
    const ok = await tenantStore.deleteRecord(req.company!.id, kind, recordId);
    if (!ok) {
      res.status(404).json({ success: false, message: 'Record not found.' });
      return;
    }
    if (kind === 'employee') await tenantStore.deleteEmployeeLogin(recordId);
    res.json({ success: true });
  } catch (err) {
    console.error('[TenantRecords] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to delete record.' });
  }
});

app.post('/api/tenant/email-campaigns/send', requireAuth, requirePermission('Manage campaigns'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const access = computeAccessState(req.company!);
    if (!access.unlockedModules.includes('marketing-tools')) {
      res.status(403).json({ success: false, message: 'Subscribe to unlock the Marketing Hub email engine.' });
      return;
    }
    const { subject, body, recipients, ctaText, ctaUrl, campaignName } = req.body || {};
    const cleanSubject = String(subject || '').trim();
    const cleanBody = String(body || '').trim();
    const rawList: string[] = Array.isArray(recipients)
      ? recipients
      : String(recipients || '')
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean);
    const validEmails = Array.from(new Set(rawList.filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)))).slice(0, 50);

    if (!cleanSubject || !cleanBody) {
      res.status(400).json({ success: false, message: 'Email subject and message body are required.' });
      return;
    }
    if (validEmails.length === 0) {
      res.status(400).json({ success: false, message: 'Provide at least one valid recipient email address.' });
      return;
    }

    const companyName = req.company!.companyName;
    const html = `
      <div style="font-family:Arial,Helvetica,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#2563eb,#1e1b6e);padding:24px 28px;color:#ffffff;">
          <div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;opacity:0.85;">${companyName}</div>
          <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">${cleanSubject.replace(/</g, '&lt;')}</h1>
        </div>
        <div style="padding:28px;color:#334155;font-size:14px;line-height:1.7;white-space:pre-line;">
          ${cleanBody.replace(/</g, '&lt;')}
          ${
            ctaText && ctaUrl
              ? `<div style="margin-top:24px;"><a href="${String(ctaUrl).replace(/"/g, '&quot;')}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px;">${String(ctaText).replace(/</g, '&lt;')}</a></div>`
              : ''
          }
        </div>
        <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;border-top:1px solid #e2e8f0;">
          Sent by ${companyName} via Pryce Marketing Hub
        </div>
      </div>
    `;

    let sentCount = 0;
    let failedCount = 0;
    for (const to of validEmails) {
      const r = await sendEmail({
        to,
        subject: cleanSubject,
        text: cleanBody,
        html,
        template: 'tenant_email_campaign'
      });
      if (r.ok) sentCount += 1;
      else failedCount += 1;
    }

    const record = await tenantStore.createRecord(req.company!.id, 'email_campaign', {
      name: String(campaignName || cleanSubject).trim(),
      subject: cleanSubject,
      body: cleanBody,
      ctaText: String(ctaText || '').trim(),
      ctaUrl: String(ctaUrl || '').trim(),
      recipients: validEmails,
      recipientCount: validEmails.length,
      sentCount,
      failedCount,
      status: sentCount > 0 ? 'Sent' : 'Failed',
      sentAt: new Date().toISOString()
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'EMAIL_CAMPAIGN_SENT',
      target: cleanSubject,
      details: { recipients: validEmails.length, sentCount, failedCount },
      ipAddress: getClientIp(req)
    });

    res.status(201).json({
      success: true,
      record,
      sentCount,
      failedCount,
      message:
        failedCount === 0
          ? `Email campaign sent to ${sentCount} recipient(s) via Postmark SMTP!`
          : `Sent to ${sentCount} recipient(s); ${failedCount} failed.`
    });
  } catch (err) {
    console.error('[TenantEmailCampaign] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to send email campaign.' });
  }
});

// ---------------------------------------------------------------------------
// AI Content Creation Studio (Pollinations AI — Text & Image + Brand Voice)
// ---------------------------------------------------------------------------
app.post('/api/tenant/ai/generate', requireAuth, requirePermission('Manage campaigns'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const access = computeAccessState(req.company!);
    if (!access.unlockedModules.includes('marketing-tools')) {
      res.status(403).json({ success: false, message: 'Subscribe to unlock the AI Content Creation Studio.' });
      return;
    }

    const {
      tool = 'social-post',
      prompt = '',
      platform = 'Instagram',
      tone = 'Professional & Persuasive',
      targetLanguage = 'French',
      repurposeFormat = 'LinkedIn Post',
      preserveBrandVoice = true,
      audience = ''
    } = req.body || {};

    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      res.status(400).json({ success: false, message: 'Please provide a topic, product, or draft text.' });
      return;
    }

    const profile = await tenantStore.getProfile(req.company!.id);
    const brandName = profile.tradingName || req.company!.companyName;
    const brandBlock = preserveBrandVoice
      ? [
          `Brand Name: ${brandName}`,
          profile.industry ? `Industry: ${profile.industry}` : '',
          profile.brand?.tagline ? `Brand Tagline: ${profile.brand.tagline}` : '',
          profile.brand?.toneOfVoice ? `Brand Voice: ${profile.brand.toneOfVoice}` : '',
          profile.brand?.guidelines ? `Brand Guidelines: ${profile.brand.guidelines}` : ''
        ]
          .filter(Boolean)
          .join('\n')
      : `Brand Name: ${brandName}`;

    const toolInstructions: Record<string, string> = {
      'social-post': `Write an engaging, ready-to-publish ${platform} social media post with a strong hook, value points, clear CTA, and 5-8 relevant hashtags.`,
      caption: `Write 3 high-converting ${platform} caption variations (Short, Storytelling, and Direct CTA) with emojis and hashtags.`,
      copywriter: `Write persuasive marketing copy with a compelling headline, subheadline, key benefits, and a strong call-to-action.`,
      hashtags: `Generate 25 strategic hashtags grouped into: High-Reach (10), Niche Industry (10), and Branded/Campaign (5) for ${platform}.`,
      'product-description': `Write a conversion-focused product description including: Hook paragraph, 5 scannable bullet benefits, technical/key highlights, and CTA.`,
      blog: `Write a well-structured, SEO-friendly blog article with an engaging title, meta description, introduction, 3-4 H2 sections, and a conclusion with CTA.`,
      email: `Write a high-converting marketing email including: 3 Subject Line options, Preview Text, Greeting, Persuasive Body, and CTA Button text.`,
      'ad-copy': `Write 3 paid advertising copy variations for ${platform} Ads, each with Headline (under 40 chars), Primary Text, and Call-to-Action.`,
      rewrite: `Rewrite the provided content to make it clearer, more engaging, and more persuasive while keeping the original core message.`,
      grammar: `Correct all grammar, spelling, punctuation, and clarity issues in the provided text. Return the polished text first, followed by a brief list of key fixes.`,
      tone: `Rewrite the provided content in a "${tone}" tone while preserving all key facts and brand voice.`,
      translation: `Translate the provided marketing content naturally into ${targetLanguage}, keeping its persuasive marketing tone and cultural relevance intact.`,
      'video-script': `Write a complete short-form video script for ${platform} with: Hook (0-3s), Scene-by-Scene Visuals & Voiceover, On-Screen Text cues, and Final CTA.`,
      repurpose: `Repurpose the provided content into a ready-to-use ${repurposeFormat}, optimizing structure and formatting for that format.`,
      'image-prompt': `Turn the user's idea into a vivid, detailed, studio-quality AI image generation prompt (lighting, composition, style, colors, no text clutter). Return ONLY the refined prompt.`
    };

    const systemPrompt = [
      'You are an expert senior marketing strategist and copywriter inside the Pryce AI Content Creation Studio.',
      brandBlock,
      audience ? `Target Audience: ${audience}` : '',
      `Requested Tone: ${tone}`,
      toolInstructions[String(tool)] || toolInstructions['social-post'],
      'Output clean, ready-to-use copy without robotic meta-commentary.'
    ]
      .filter(Boolean)
      .join('\n\n');

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (process.env.POLLINATIONS_API_KEY) {
      headers.Authorization = `Bearer ${process.env.POLLINATIONS_API_KEY}`;
    }

    const aiRes = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: 'openai',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: cleanPrompt }
        ]
      })
    });

    if (!aiRes.ok) {
      const errTxt = await aiRes.text().catch(() => '');
      res.status(502).json({
        success: false,
        message: `AI engine returned ${aiRes.status}. ${errTxt.slice(0, 140) || 'Please try again.'}`
      });
      return;
    }

    const output = (await aiRes.text()).trim();
    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'AI_CONTENT_GENERATED',
      target: String(tool),
      details: { platform, tone, preserveBrandVoice: Boolean(preserveBrandVoice) },
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, output, provider: 'Pryce AI' });
  } catch (err) {
    console.error('[AiStudio] Text generation error:', err);
    res.status(500).json({ success: false, message: 'Unable to reach the AI engine right now. Please try again.' });
  }
});

app.post('/api/tenant/ai/image', requireAuth, requirePermission('Manage campaigns'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const access = computeAccessState(req.company!);
    if (!access.unlockedModules.includes('marketing-tools')) {
      res.status(403).json({ success: false, message: 'Subscribe to unlock AI Image Generation.' });
      return;
    }

    const { prompt = '', width = 1024, height = 1024, model = 'flux' } = req.body || {};
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      res.status(400).json({ success: false, message: 'Please describe the image you want to generate.' });
      return;
    }

    const w = Math.min(1536, Math.max(256, Number(width) || 1024));
    const h = Math.min(1536, Math.max(256, Number(height) || 1024));
    const encoded = encodeURIComponent(cleanPrompt);
    const seed = Math.floor(Math.random() * 999999);
    const apiKey = process.env.POLLINATIONS_API_KEY || '';

    const candidateUrl = apiKey
      ? `https://gen.pollinations.ai/image/${encoded}?width=${w}&height=${h}&model=${encodeURIComponent(String(model))}&seed=${seed}&nologo=true`
      : `https://image.pollinations.ai/prompt/${encoded}?width=${w}&height=${h}&model=${encodeURIComponent(String(model))}&seed=${seed}`;

    const headers: Record<string, string> = {};
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const imgRes = await fetch(candidateUrl, { headers });
    if (!imgRes.ok) {
      res.status(imgRes.status === 402 ? 402 : 502).json({
        success: false,
        requiresApiKey: imgRes.status === 402 || imgRes.status === 401,
        message:
          imgRes.status === 402 || imgRes.status === 401
            ? 'AI Image Generation is not yet activated on this workspace. Configure the AI image key in environment settings.'
            : `AI Image engine returned status ${imgRes.status}. Please try again.`
      });
      return;
    }

    const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await imgRes.arrayBuffer());
    const dataUrl = `data:${contentType};base64,${buf.toString('base64')}`;

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'AI_IMAGE_GENERATED',
      target: cleanPrompt.slice(0, 80),
      details: { width: w, height: h, model },
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, imageUrl: dataUrl, provider: 'Pryce AI' });
  } catch (err) {
    console.error('[AiStudio] Image generation error:', err);
    res.status(500).json({ success: false, message: 'Failed to generate image right now. Please try again.' });
  }
});

// ---------------------------------------------------------------------------
// Marketer Recruitment, Self-Service KYM & Document Verification
// ---------------------------------------------------------------------------
app.post('/api/tenant/marketers/recruit', requireAuth, requirePermission('Manage marketers'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const body = req.body || {};
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!fullName || !email) {
      res.status(400).json({ success: false, message: 'Marketer full name and work email are required.' });
      return;
    }
    if (password && password.length < 8) {
      res.status(400).json({ success: false, message: 'Marketer portal password must be at least 8 characters.' });
      return;
    }

    // Check email clash if creating portal login
    if (password) {
      const ownerClash = await companyStore.findByEmail(email);
      const loginClash = await tenantStore.findEmployeeLoginByEmail(email);
      if (ownerClash || loginClash) {
        res.status(409).json({ success: false, message: 'That email already has an active portal login.' });
        return;
      }
    }

    const qrId = `PRY-${Math.floor(100000 + Math.random() * 900000)}`;
    const cleaned = cleanRecordData({ ...body, password: undefined }, 'marketer_kym') || {};
    const hasDocs = Boolean(cleaned.passportPhoto || cleaned.govIdDoc || cleaned.proofOfAddressDoc || cleaned.signedNdaDoc);
    const kymStatus = hasDocs ? 'Under Review' : 'Pending Submission';
    const portalRole = String(body.portalRole || 'Field Marketer').trim();

    if (password && !(await canAssignRole(req, portalRole))) {
      denyPermission(res, ['a role within your own permissions']);
      return;
    }

    // 1. Provision marketer portal login (assigned role) so they can sign in & complete KYM
    let employeeRecordId = '';
    if (password) {
      await tenantStore.ensureDefaultRoles(req.company!.id);
      const empRec = await tenantStore.createRecord(req.company!.id, 'employee', {
        name: fullName,
        email,
        phone: String(body.phone || '').trim(),
        jobTitle: String(body.role || 'Field Marketer').trim(),
        role: portalRole,
        department: String(body.department || 'Marketing').trim(),
        branch: String(body.territory || '').trim(),
        status: 'Active',
        loginEnabled: true,
        isMarketer: true
      });
      employeeRecordId = empRec.id;
      await tenantStore.setEmployeeLogin(req.company!.id, empRec.id, email, hashPassword(password));
    }

    // 2. Save full recruiter & KYM dossier (including viewable credentials for company owner/manager)
    const kymRecord = await tenantStore.createRecord(req.company!.id, 'marketer_kym', {
      ...cleaned,
      fullName,
      email,
      qrId,
      role: String(body.role || 'Field Marketer').trim(),
      portalRole,
      territory: String(body.territory || 'Assigned Territory').trim(),
      kymStatus,
      loginEnabled: Boolean(password),
      portalPassword: password || '',
      employeeRecordId,
      recruitedBy: req.employee?.email || req.company!.email
    });

    // 3. Sync into core marketers workspace table so Overview KPIs & leaderboards stay live
    await companyStore.addWorkspaceRecord(req.company!, 'recruitment-kym', {
      name: fullName,
      role: String(body.role || 'Field Marketer').trim(),
      territory: String(body.territory || 'Assigned Territory').trim(),
      qrId
    });

    // 4. Automatically send branded HTML Welcome Email with login credentials
    let welcomeEmailSent = false;
    if (password) {
      const mailRes = await sendMarketerWelcomeEmail({
        to: email,
        fullName,
        companyName: req.company!.companyName,
        portalRole,
        qrId,
        password,
        isResend: false
      });
      welcomeEmailSent = mailRes.ok;
    }

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'MARKETER_RECRUITED',
      target: fullName,
      details: { email, qrId, portalRole, loginEnabled: Boolean(password), welcomeEmailSent },
      ipAddress: getClientIp(req)
    });

    const refreshedCompany = await companyStore.findById(req.company!.id);
    res.status(201).json({
      success: true,
      record: kymRecord,
      welcomeEmailSent,
      company: refreshedCompany ? sanitizeCompany(refreshedCompany) : null,
      message: password
        ? welcomeEmailSent
          ? `${fullName} recruited, portal login created, and welcome email sent to ${email}!`
          : `${fullName} recruited and portal login created! (Email could not be delivered — check SMTP settings.)`
        : `${fullName} recruited and added to your KYM roster.`
    });
  } catch (err) {
    console.error('[RecruitMarketer] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to recruit marketer.' });
  }
});

app.get('/api/tenant/my-kym', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const email = (req.employee?.email || req.company!.email).trim().toLowerCase();
    const list = await tenantStore.listRecords(req.company!.id, 'marketer_kym');
    const mine = list.find((r) => String(r.data.email || '').trim().toLowerCase() === email) || null;
    res.json({ success: true, record: mine });
  } catch (err) {
    console.error('[MyKym] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to load your KYM profile.' });
  }
});

app.put('/api/tenant/my-kym', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const email = (req.employee?.email || req.company!.email).trim().toLowerCase();
    const fullName = req.employee?.name || req.company!.contactName;
    const cleaned = cleanRecordData(req.body, 'marketer_kym') || {};
    const list = await tenantStore.listRecords(req.company!.id, 'marketer_kym');
    const existing = list.find((r) => String(r.data.email || '').trim().toLowerCase() === email);

    const merged: Record<string, any> = {
      ...(existing?.data || {}),
      ...cleaned,
      email,
      fullName: String(cleaned.fullName || existing?.data.fullName || fullName).trim(),
      qrId: existing?.data.qrId || `PRY-${Math.floor(100000 + Math.random() * 900000)}`
    };

    // Automatically move to Under Review when marketer submits documents (unless already Verified)
    const hasDocs = Boolean(merged.passportPhoto || merged.govIdDoc || merged.proofOfAddressDoc || merged.signedNdaDoc);
    if (merged.kymStatus !== 'Verified') {
      merged.kymStatus = hasDocs ? 'Under Review' : 'Pending Submission';
    }
    merged.submittedAt = new Date().toISOString();

    const record = existing
      ? await tenantStore.updateRecord(req.company!.id, 'marketer_kym', existing.id, merged)
      : await tenantStore.createRecord(req.company!.id, 'marketer_kym', merged);

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: email,
      action: 'MARKETER_KYM_SUBMITTED',
      target: merged.fullName,
      details: { kymStatus: merged.kymStatus, hasDocs },
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, record, message: 'Your details and KYM verification documents have been submitted!' });
  } catch (err) {
    console.error('[MyKymUpdate] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to save KYM submission.' });
  }
});

app.patch('/api/tenant/marketers/:id/kym-status', requireAuth, requirePermission('Manage marketers'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status, reviewNote } = req.body || {};
    if (!['Pending Submission', 'Under Review', 'Verified', 'Resubmit Required'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid KYM status.' });
      return;
    }
    const id = String(req.params.id);
    const list = await tenantStore.listRecords(req.company!.id, 'marketer_kym');
    const existing = list.find((r) => r.id === id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Marketer KYM record not found.' });
      return;
    }

    const updated = await tenantStore.updateRecord(req.company!.id, 'marketer_kym', id, {
      ...existing.data,
      kymStatus: status,
      reviewNote: String(reviewNote || '').trim(),
      reviewedBy: req.employee?.email || req.company!.email,
      reviewedAt: new Date().toISOString()
    });

    // Also update core marketers table kym_status in PostgreSQL if matched by qr_id or name
    if (isPostgresActive() && existing.data.qrId) {
      await getPool()!.query(
        'UPDATE marketers SET kym_status = $1 WHERE company_id = $2 AND qr_id = $3',
        [status === 'Verified' ? 'Verified' : 'Pending', req.company!.id, existing.data.qrId]
      );
    }

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'MARKETER_KYM_REVIEWED',
      target: String(existing.data.fullName || id),
      details: { status, reviewNote },
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, record: updated, message: `Marketer KYM marked as ${status}.` });
  } catch (err) {
    console.error('[ReviewKym] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to update KYM status.' });
  }
});

app.put('/api/tenant/marketers/:id', requireAuth, requirePermission('Manage marketers'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const body = req.body || {};
    const list = await tenantStore.listRecords(req.company!.id, 'marketer_kym');
    const existing = list.find((r) => r.id === id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Marketer record not found.' });
      return;
    }

    const fullName = String(body.fullName || existing.data.fullName || '').trim();
    const email = String(body.email || existing.data.email || '').trim().toLowerCase();
    const portalRole = String(body.portalRole || existing.data.portalRole || 'Field Marketer').trim();
    const newPassword = typeof body.password === 'string' && body.password.trim() ? body.password.trim() : '';

    if (!fullName || !email) {
      res.status(400).json({ success: false, message: 'Full name and work email are required.' });
      return;
    }
    if (newPassword && newPassword.length < 8) {
      res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
      return;
    }
    if (!(await canAssignRole(req, portalRole))) {
      denyPermission(res, ['a role within your own permissions']);
      return;
    }

    // Locate or create linked employee record so role, email & password stay 100% synced
    const employees = await tenantStore.listRecords(req.company!.id, 'employee');
    let empRec =
      employees.find((e) => e.id === existing.data.employeeRecordId) ||
      employees.find((e) => String(e.data.email || '').trim().toLowerCase() === String(existing.data.email || '').trim().toLowerCase());

    // Email clash check if email changed or new login being created
    const loginClash = await tenantStore.findEmployeeLoginByEmail(email);
    const ownerClash = await companyStore.findByEmail(email);
    if (ownerClash || (loginClash && (!empRec || loginClash.id !== empRec.id))) {
      res.status(409).json({ success: false, message: 'That email is already used by another portal account.' });
      return;
    }

    let employeeRecordId = empRec?.id || '';
    let loginEnabled = Boolean(existing.data.loginEnabled);
    let portalPassword = String(existing.data.portalPassword || '');

    if (empRec) {
      await tenantStore.updateRecord(req.company!.id, 'employee', empRec.id, {
        ...empRec.data,
        name: fullName,
        email,
        phone: String(body.phone ?? empRec.data.phone ?? '').trim(),
        jobTitle: String(body.role ?? empRec.data.jobTitle ?? 'Field Marketer').trim(),
        role: portalRole,
        branch: String(body.territory ?? empRec.data.branch ?? '').trim(),
        status: String(body.accountStatus || empRec.data.status || 'Active'),
        loginEnabled: loginEnabled || Boolean(newPassword)
      });
      if (newPassword) {
        await tenantStore.setEmployeeLogin(req.company!.id, empRec.id, email, hashPassword(newPassword));
        loginEnabled = true;
        portalPassword = newPassword;
      } else if (loginEnabled) {
        await tenantStore.setEmployeeLogin(req.company!.id, empRec.id, email);
      }
    } else if (newPassword) {
      await tenantStore.ensureDefaultRoles(req.company!.id);
      const createdEmp = await tenantStore.createRecord(req.company!.id, 'employee', {
        name: fullName,
        email,
        phone: String(body.phone || '').trim(),
        jobTitle: String(body.role || 'Field Marketer').trim(),
        role: portalRole,
        department: 'Marketing',
        branch: String(body.territory || '').trim(),
        status: String(body.accountStatus || 'Active'),
        loginEnabled: true,
        isMarketer: true
      });
      employeeRecordId = createdEmp.id;
      await tenantStore.setEmployeeLogin(req.company!.id, createdEmp.id, email, hashPassword(newPassword));
      loginEnabled = true;
      portalPassword = newPassword;
    }

    const cleaned = cleanRecordData({ ...body, password: undefined }, 'marketer_kym') || {};
    const updated = await tenantStore.updateRecord(req.company!.id, 'marketer_kym', id, {
      ...existing.data,
      ...cleaned,
      fullName,
      email,
      portalRole,
      employeeRecordId,
      loginEnabled,
      portalPassword
    });

    if (isPostgresActive() && existing.data.qrId) {
      await getPool()!.query(
        'UPDATE marketers SET name = $1, role = $2, territory = $3 WHERE company_id = $4 AND qr_id = $5',
        [fullName, String(body.role || existing.data.role || 'Field Marketer'), String(body.territory || existing.data.territory || ''), req.company!.id, existing.data.qrId]
      );
    }

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'MARKETER_PROFILE_UPDATED',
      target: fullName,
      details: { email, portalRole, passwordReset: Boolean(newPassword) },
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, record: updated, message: `${fullName}'s profile and role updated.` });
  } catch (err) {
    console.error('[UpdateMarketer] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to update marketer profile.' });
  }
});

app.post('/api/tenant/marketers/:id/resend-credentials', requireAuth, requirePermission('Manage marketers'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const list = await tenantStore.listRecords(req.company!.id, 'marketer_kym');
    const existing = list.find((r) => r.id === id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Marketer record not found.' });
      return;
    }

    const d = existing.data;
    const email = String(d.email || '').trim().toLowerCase();
    const fullName = String(d.fullName || 'Marketer').trim();
    const portalRole = String(d.portalRole || 'Field Marketer').trim();
    const qrId = String(d.qrId || 'PRY-ID');
    let password = String(d.portalPassword || '').trim();

    // If no saved password yet, generate a clean secure password & provision login automatically
    if (!password) {
      password = `Pryce${Math.floor(100000 + Math.random() * 900000)}!`;
      const employees = await tenantStore.listRecords(req.company!.id, 'employee');
      let empRec =
        employees.find((e) => e.id === d.employeeRecordId) ||
        employees.find((e) => String(e.data.email || '').trim().toLowerCase() === email);
      if (!empRec) {
        await tenantStore.ensureDefaultRoles(req.company!.id);
        empRec = await tenantStore.createRecord(req.company!.id, 'employee', {
          name: fullName,
          email,
          phone: String(d.phone || '').trim(),
          jobTitle: String(d.role || 'Field Marketer').trim(),
          role: portalRole,
          department: 'Marketing',
          branch: String(d.territory || '').trim(),
          status: 'Active',
          loginEnabled: true,
          isMarketer: true
        });
      }
      await tenantStore.setEmployeeLogin(req.company!.id, empRec.id, email, hashPassword(password));
      await tenantStore.updateRecord(req.company!.id, 'marketer_kym', id, {
        ...d,
        employeeRecordId: empRec.id,
        loginEnabled: true,
        portalPassword: password,
        portalRole
      });
    }

    const mailRes = await sendMarketerWelcomeEmail({
      to: email,
      fullName,
      companyName: req.company!.companyName,
      portalRole,
      qrId,
      password,
      isResend: true
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: mailRes.ok ? 'MARKETER_CREDENTIALS_RESENT' : 'MARKETER_CREDENTIALS_RESEND_FAILED',
      target: email,
      details: { fullName, portalRole, error: mailRes.error },
      ipAddress: getClientIp(req)
    });

    if (!mailRes.ok) {
      res.status(502).json({ success: false, message: mailRes.error || 'Could not send credentials email via SMTP.' });
      return;
    }

    res.json({ success: true, message: `Login credentials resent to ${email} via Postmark SMTP!` });
  } catch (err) {
    console.error('[ResendMarketerCreds] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to resend login credentials.' });
  }
});

// ---------------------------------------------------------------------------
// Production CRM & Marketer Commission Management APIs
// ---------------------------------------------------------------------------
app.post('/api/tenant/crm/deals/:id/close-won', requireAuth, requirePermission('Manage CRM & leads', 'Manage sales'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const deals = await tenantStore.listRecords(req.company!.id, 'crm_deal');
    const deal = deals.find((d) => d.id === id);
    if (!deal) {
      res.status(404).json({ success: false, message: 'CRM deal not found.' });
      return;
    }

    const d = deal.data;
    const dealValue = Number(d.value) || 0;
    const marketerName = String(d.assignedTo || '').trim();
    const closedAt = new Date().toISOString();

    const updatedDeal = await tenantStore.updateRecord(req.company!.id, 'crm_deal', id, {
      ...d,
      stage: 'Closed Won',
      closedAt
    });

    // Calculate marketer commission automatically if a marketer is assigned & not already generated
    let commissionRecord = null;
    if (marketerName && !d.commissionGenerated) {
      const kymList = await tenantStore.listRecords(req.company!.id, 'marketer_kym');
      const matchedMarketer = kymList.find(
        (m) => String(m.data.fullName || '').trim().toLowerCase() === marketerName.toLowerCase()
      );
      const commType = String(matchedMarketer?.data.commissionType || 'percentage');
      const commRate = Number(matchedMarketer?.data.commissionRate ?? 5);
      const amount =
        commType === 'flat' ? commRate : Math.round(((dealValue * commRate) / 100) * 100) / 100;

      commissionRecord = await tenantStore.createRecord(req.company!.id, 'commission', {
        dealId: id,
        clientName: String(d.clientName || ''),
        marketerName,
        marketerEmail: String(matchedMarketer?.data.email || ''),
        dealValue,
        commissionType: commType,
        commissionRate: commRate,
        amount,
        bankName: String(matchedMarketer?.data.bankName || ''),
        accountNumber: String(matchedMarketer?.data.accountNumber || ''),
        accountName: String(matchedMarketer?.data.accountName || ''),
        status: 'Pending Approval',
        reference: `COM-${Date.now().toString().slice(-6)}`,
        earnedAt: closedAt
      });

      await tenantStore.updateRecord(req.company!.id, 'crm_deal', id, {
        ...d,
        stage: 'Closed Won',
        closedAt,
        commissionGenerated: true,
        commissionId: commissionRecord.id
      });
    }

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'CRM_DEAL_CLOSED_WON',
      target: String(d.clientName || id),
      details: { dealValue, marketerName, commissionAmount: commissionRecord?.data?.amount || 0 },
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      deal: updatedDeal,
      commission: commissionRecord,
      message: commissionRecord
        ? `Deal closed! Commission of ${commissionRecord.data.amount.toLocaleString()} accrued for ${marketerName}.`
        : 'Deal marked as Closed Won!'
    });
  } catch (err) {
    console.error('[CloseWonDeal] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to close deal.' });
  }
});

app.patch('/api/tenant/commissions/:id/status', requireAuth, requirePermission('Manage CRM & leads', 'Manage billing'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { status, paymentReference, note } = req.body || {};
    if (!['Pending Approval', 'Approved', 'Paid', 'On Hold'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid commission status.' });
      return;
    }
    const list = await tenantStore.listRecords(req.company!.id, 'commission');
    const existing = list.find((c) => c.id === id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Commission record not found.' });
      return;
    }

    const patch: Record<string, any> = {
      ...existing.data,
      status,
      note: note !== undefined ? String(note).trim() : existing.data.note || ''
    };
    if (status === 'Approved') {
      patch.approvedBy = req.employee?.email || req.company!.email;
      patch.approvedAt = new Date().toISOString();
    }
    if (status === 'Paid') {
      patch.paidBy = req.employee?.email || req.company!.email;
      patch.paidAt = new Date().toISOString();
      if (paymentReference) patch.reference = String(paymentReference).trim();
    }

    const updated = await tenantStore.updateRecord(req.company!.id, 'commission', id, patch);
    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: `COMMISSION_${String(status).toUpperCase().replace(/\s+/g, '_')}`,
      target: `${existing.data.marketerName} — ${existing.data.clientName}`,
      details: { amount: existing.data.amount, reference: patch.reference },
      ipAddress: getClientIp(req)
    });

    res.json({ success: true, record: updated, message: `Commission marked as ${status}.` });
  } catch (err) {
    console.error('[CommissionStatus] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to update commission status.' });
  }
});

// ---------------------------------------------------------------------------
// Brand & Product Training LMS (Quiz Grading, Certifications & Starter Seed)
// ---------------------------------------------------------------------------
app.post('/api/tenant/training/courses/:id/submit-quiz', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const courseId = String(req.params.id);
    const courses = await tenantStore.listRecords(req.company!.id, 'training_course');
    const course = courses.find((c) => c.id === courseId);
    if (!course) {
      res.status(404).json({ success: false, message: 'Training course not found.' });
      return;
    }

    const d = course.data;
    const quiz: { question: string; options: string[]; correctIndex: number }[] = Array.isArray(d.quiz) ? d.quiz : [];
    const answers: number[] = Array.isArray(req.body?.answers) ? req.body.answers.map((a: any) => Number(a)) : [];
    const passingScore = Math.min(100, Math.max(0, Number(d.passingScore ?? 70)));

    let correctCount = 0;
    quiz.forEach((q, idx) => {
      if (answers[idx] === Number(q.correctIndex)) correctCount += 1;
    });

    const totalQuestions = quiz.length;
    const scorePct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 100;
    const passed = scorePct >= passingScore;
    const certificateId = passed ? `CERT-${Math.floor(100000 + Math.random() * 900000)}` : '';
    const learnerName = String(req.body?.learnerName || req.employee?.name || req.company!.contactName).trim();
    const learnerEmail = String(req.employee?.email || req.company!.email).trim().toLowerCase();

    const attempt = await tenantStore.createRecord(req.company!.id, 'training_attempt', {
      courseId,
      courseTitle: String(d.title || 'Training Course'),
      category: String(d.category || 'Brand Voice'),
      learnerName,
      learnerEmail,
      correctCount,
      totalQuestions,
      scorePct,
      passingScore,
      passed,
      certificateId,
      completedAt: new Date().toISOString()
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: learnerEmail,
      action: passed ? 'BRAND_TRAINING_CERTIFIED' : 'BRAND_TRAINING_ATTEMPTED',
      target: String(d.title || courseId),
      details: { learnerName, scorePct, passed, certificateId },
      ipAddress: getClientIp(req)
    });

    res.status(201).json({
      success: true,
      attempt,
      scorePct,
      correctCount,
      totalQuestions,
      passed,
      certificateId,
      message: passed
        ? `Congratulations! You passed with ${scorePct}% and earned certificate ${certificateId}.`
        : `You scored ${scorePct}% (${passingScore}% required to pass). Review the lesson and try again.`
    });
  } catch (err) {
    console.error('[TrainingQuiz] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to grade training quiz.' });
  }
});

app.post('/api/tenant/training/seed-starter', requireAuth, requirePermission('Manage marketers', 'Manage settings'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const companyName = req.company!.companyName;
    const existing = await tenantStore.listRecords(req.company!.id, 'training_course');
    const existingTitles = new Set(existing.map((c) => String(c.data.title || '').toLowerCase()));

    const starters = [
      {
        title: `${companyName} Brand Voice & Customer Promise`,
        category: 'Brand Identity & Voice',
        level: 'Beginner',
        durationMins: 20,
        passingScore: 70,
        status: 'Published',
        summary: 'Master our brand positioning, tone of voice, and approved customer messaging standards.',
        content: `Welcome to ${companyName}!\n\n1. Brand Positioning:\nAlways present ${companyName} as a reliable, solution-first partner. Lead every conversation with the customer's measurable outcome.\n\n2. Tone of Voice:\nBe confident, clear, respectful, and transparent. Never exaggerate delivery timelines or make unapproved discount promises.\n\n3. Field & Digital Etiquette:\nAlways wear or present your verified Pryce QR Digital ID during field visits and respond to WhatsApp/web enquiries promptly.`,
        assignedMarketers: [],
        quiz: [
          {
            id: 'q1',
            question: `What should marketers lead with when pitching ${companyName}?`,
            options: ['Unapproved discounts', 'The customer’s measurable outcome and value', 'Competitor gossip', 'Technical jargon'],
            correctIndex: 1
          },
          {
            id: 'q2',
            question: 'What should a field marketer present to build trust during in-person visits?',
            options: ['A handwritten note', 'Their verified Pryce QR Digital ID', 'No identification', 'Personal bank account'],
            correctIndex: 1
          }
        ]
      },
      {
        title: 'Product Knowledge & Objection Handling Playbook',
        category: 'Product Knowledge',
        level: 'Intermediate',
        durationMins: 30,
        passingScore: 70,
        status: 'Published',
        summary: 'Learn core product benefits, pricing clarity, and how to turn common buyer objections into closed deals.',
        content: `Handling Buyer Objections:\n\n1. "Your price is too high":\nReframe price around ROI, warranty/support, and total cost of ownership.\n\n2. "I need to think about it":\nIdentify the exact hesitation (budget, timing, or decision-maker) and schedule a concrete follow-up date in the CRM.\n\n3. Always log every prospect interaction inside Pryce CRM immediately after the call or visit.`,
        assignedMarketers: [],
        quiz: [
          {
            id: 'q1',
            question: 'When a prospect says "I need to think about it", what is the best next step?',
            options: ['End the conversation permanently', 'Uncover the specific hesitation and schedule a CRM follow-up date', 'Offer a 50% unapproved discount', 'Ignore the lead'],
            correctIndex: 1
          },
          {
            id: 'q2',
            question: 'Where must all prospect notes and next follow-ups be logged?',
            options: ['Only on paper', 'Inside the Pryce CRM Pipeline', 'In a personal chat', 'Nowhere'],
            correctIndex: 1
          }
        ]
      },
      {
        title: 'CRM Pipeline, Commissions & KYM Compliance',
        category: 'CRM & ERP Tools',
        level: 'Beginner',
        durationMins: 15,
        passingScore: 70,
        status: 'Published',
        summary: 'Understand lead stages, how commissions are accrued on Closed Won deals, and KYM compliance.',
        content: `CRM & Commission Guidelines:\n\n1. Pipeline Discipline:\nMove leads accurately from New → Contacted → Qualified → Proposal → Negotiation → Closed Won.\n\n2. Commission Payouts:\nCommissions are automatically calculated when deals are verified as Closed Won and settled directly to your KYM-verified bank account.\n\n3. KYM Compliance:\nKeep your Government ID, Proof of Address, and bank details up to date in My KYM & Verification.`,
        assignedMarketers: [],
        quiz: [
          {
            id: 'q1',
            question: 'When is a marketer’s commission automatically accrued?',
            options: ['When a lead is first entered', 'When the CRM deal is marked Closed Won', 'Before contacting the prospect', 'Never'],
            correctIndex: 1
          },
          {
            id: 'q2',
            question: 'Where do marketers update their KYM documents and bank payout details?',
            options: ['My KYM & Verification in the sidebar', 'Public homepage', 'Social media comments', 'External spreadsheet'],
            correctIndex: 0
          }
        ]
      }
    ];

    let created = 0;
    for (const s of starters) {
      if (!existingTitles.has(s.title.toLowerCase())) {
        await tenantStore.createRecord(req.company!.id, 'training_course', s);
        created += 1;
      }
    }

    res.status(201).json({
      success: true,
      created,
      message: created > 0 ? `Added ${created} starter brand training course(s)!` : 'Starter courses are already present.'
    });
  } catch (err) {
    console.error('[SeedTraining] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to seed starter training courses.' });
  }
});

// ---------------------------------------------------------------------------
// Stock, Inventory & Product Movement Audit Trail API
// ---------------------------------------------------------------------------
app.post('/api/tenant/inventory/items/:id/move', requireAuth, requirePermission('Manage inventory'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { type, quantity, marketerName = '', toLocation = '', note = '' } = req.body || {};
    const qty = Math.max(1, Math.floor(Number(quantity) || 0));
    if (!['restock', 'allocate', 'return', 'sale', 'damaged', 'transfer'].includes(String(type))) {
      res.status(400).json({ success: false, message: 'Invalid movement type.' });
      return;
    }

    const items = await tenantStore.listRecords(req.company!.id, 'stock_item');
    const item = items.find((i) => i.id === id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Stock item not found.' });
      return;
    }

    const d = item.data;
    let warehouseStock = Number(d.warehouseStock) || 0;
    let allocated = Number(d.allocatedToMarketers) || 0;
    const reorderLevel = Number(d.reorderLevel ?? 20);
    let fromLabel = String(d.warehouse || 'Main Warehouse');
    let toLabel = String(toLocation || marketerName || 'Customer');
    let movementLabel = 'Adjustment';

    if (type === 'restock') {
      warehouseStock += qty;
      fromLabel = String(d.supplier || 'Supplier');
      toLabel = String(d.warehouse || 'Main Warehouse');
      movementLabel = 'Restock (In)';
    } else if (type === 'allocate') {
      if (qty > warehouseStock) {
        res.status(400).json({ success: false, message: `Only ${warehouseStock} units available in warehouse.` });
        return;
      }
      warehouseStock -= qty;
      allocated += qty;
      toLabel = String(marketerName || 'Field Marketer');
      movementLabel = 'Allocated to Marketer';
    } else if (type === 'return') {
      if (qty > allocated) {
        res.status(400).json({ success: false, message: `Only ${allocated} allocated units available to return.` });
        return;
      }
      allocated -= qty;
      warehouseStock += qty;
      fromLabel = String(marketerName || 'Field Marketer');
      toLabel = String(d.warehouse || 'Main Warehouse');
      movementLabel = 'Marketer Return';
    } else if (type === 'sale') {
      if (marketerName && allocated >= qty) {
        allocated -= qty;
        fromLabel = String(marketerName);
      } else if (warehouseStock >= qty) {
        warehouseStock -= qty;
      } else {
        res.status(400).json({ success: false, message: 'Insufficient stock to record this dispatch/sale.' });
        return;
      }
      toLabel = String(toLocation || 'Customer Sale');
      movementLabel = 'Field Sale (Out)';
    } else if (type === 'damaged') {
      warehouseStock = Math.max(0, warehouseStock - qty);
      toLabel = 'Write-Off / Damaged';
      movementLabel = 'Damaged / Adjustment';
    } else if (type === 'transfer') {
      if (qty > warehouseStock) {
        res.status(400).json({ success: false, message: `Only ${warehouseStock} units available to transfer.` });
        return;
      }
      toLabel = String(toLocation || 'Secondary Branch');
      movementLabel = 'Branch Transfer';
    }

    const nextStatus =
      warehouseStock <= 0 ? 'Out of Stock' : warehouseStock <= reorderLevel ? 'Low Stock' : 'Healthy';

    const updatedItem = await tenantStore.updateRecord(req.company!.id, 'stock_item', id, {
      ...d,
      warehouseStock,
      allocatedToMarketers: allocated,
      status: nextStatus
    });

    const movement = await tenantStore.createRecord(req.company!.id, 'stock_movement', {
      itemId: id,
      sku: String(d.sku || ''),
      product: String(d.product || ''),
      type: movementLabel,
      quantity: qty,
      unitPrice: Number(d.unitPrice) || 0,
      value: qty * (Number(d.unitPrice) || 0),
      marketerName: String(marketerName || '').trim(),
      fromLocation: fromLabel,
      toLocation: toLabel,
      note: String(note || '').trim(),
      reference: `MOV-${Date.now().toString().slice(-6)}`,
      recordedBy: req.employee?.email || req.company!.email,
      movedAt: new Date().toISOString()
    });

    await adminStore.logAudit({
      actorType: 'company',
      actorEmail: req.employee?.email || req.company!.email,
      action: 'STOCK_MOVEMENT_RECORDED',
      target: `${d.product} (${movementLabel} × ${qty})`,
      details: { sku: d.sku, warehouseStock, allocatedToMarketers: allocated, fromLabel, toLabel },
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      item: updatedItem,
      movement,
      message: `${movementLabel} (${qty} units of ${d.product}) recorded.`
    });
  } catch (err) {
    console.error('[StockMove] Error:', err);
    res.status(500).json({ success: false, message: 'Unable to record stock movement.' });
  }
});

// ---------------------------------------------------------------------------
// Shotora AI Partner API Integration (§1-§9: Keys, Live/Test Mode, Vendors,
// Staff, Access Tokens, In-App Customer Messaging, Usage, Webhooks)
// ---------------------------------------------------------------------------
const seenShotoraWebhookIds = new Set<string>();

function makeShotoraVendorRef(companyId: string): string {
  const cleaned = companyId.replace(/[^a-zA-Z0-9._:-]/g, '_');
  return `pryce_${cleaned}`.slice(0, 100);
}

async function getCompanyShotoraVendor(companyId: string, mode?: 'test' | 'live') {
  const records = await tenantStore.listRecords(companyId, 'shotora_vendor');
  if (mode) {
    const exact = records.find((r) => r.data.mode === mode);
    if (exact) return exact;
  }
  return records[0] || null;
}

// Super Admin ONLY: Shotora AI Partner API Keys, Live/Test Mode & Partner-wide Usage
app.get('/api/admin/shotora/config', requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const cfg = getPublicShotoraConfig();
    const host = req.get('host') || 'gopryce.com';
    const proto = req.headers['x-forwarded-proto'] ? String(req.headers['x-forwarded-proto']).split(',')[0] : req.protocol || 'https';
    res.json({
      success: true,
      config: cfg,
      webhookUrl: `${proto}://${host}/api/webhooks/shotora`
    });
  } catch (err) {
    console.error('[AdminShotora] GET config error:', err);
    res.status(500).json({ success: false, message: 'Unable to load Shotora AI Partner configuration.' });
  }
});

app.put('/api/admin/shotora/config', requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      mode,
      liveBaseUrl,
      liveApiKey,
      liveWebhookSecret,
      testBaseUrl,
      testApiKey,
      testWebhookSecret
    } = req.body || {};

    const saved = await saveShotoraConfigToDb({
      mode: mode === 'live' ? 'live' : mode === 'test' ? 'test' : undefined,
      liveBaseUrl: typeof liveBaseUrl === 'string' ? liveBaseUrl : undefined,
      liveApiKey: typeof liveApiKey === 'string' ? liveApiKey : undefined,
      liveWebhookSecret: typeof liveWebhookSecret === 'string' ? liveWebhookSecret : undefined,
      testBaseUrl: typeof testBaseUrl === 'string' ? testBaseUrl : undefined,
      testApiKey: typeof testApiKey === 'string' ? testApiKey : undefined,
      testWebhookSecret: typeof testWebhookSecret === 'string' ? testWebhookSecret : undefined
    });

    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'SHOTORA_CONFIG_UPDATED',
      target: `Shotora AI (${saved.mode.toUpperCase()} mode)`,
      details: {
        mode: saved.mode,
        liveBaseUrl: saved.liveBaseUrl,
        testBaseUrl: saved.testBaseUrl,
        liveKeyUpdated: Boolean(liveApiKey),
        testKeyUpdated: Boolean(testApiKey)
      },
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      config: getPublicShotoraConfig(),
      message: `Shotora AI Partner settings saved (${saved.mode.toUpperCase()} mode active).`
    });
  } catch (err) {
    console.error('[AdminShotora] PUT config error:', err);
    res.status(500).json({ success: false, message: 'Unable to save Shotora AI Partner configuration.' });
  }
});

app.post('/api/admin/shotora/test-connection', requireAdmin, async (_req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const result = await shotoraRequest<{ data?: unknown[]; nextCursor?: string }>('/v1/partner/vendors?limit=1');
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      mode: active.mode,
      status: result.status,
      message: result.data?.message || `Shotora AI returned HTTP ${result.status}. Check your ${active.mode.toUpperCase()} secret key.`
    });
    return;
  }
  res.json({
    success: true,
    mode: active.mode,
    status: result.status,
    vendorCount: Array.isArray(result.data?.data) ? result.data.data.length : 0,
    message: `Connected to Shotora AI (${active.mode.toUpperCase()} mode) at ${active.baseUrl}.`
  });
});

app.get('/api/admin/shotora/usage', requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month) ? req.query.month : '';
  const result = await shotoraRequest(`/v1/partner/usage${month ? `?month=${encodeURIComponent(month)}` : ''}`);
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      mode: active.mode,
      message: result.data?.message || `Unable to fetch Shotora AI usage (HTTP ${result.status}).`
    });
    return;
  }
  res.json({ success: true, mode: active.mode, usage: result.data });
});

// Tenant / Vendor Shotora AI endpoints (never expose partner keys or allow key mutation)
app.get('/api/tenant/shotora/config', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const cfg = getPublicShotoraConfig();
    const vendorRec = await getCompanyShotoraVendor(req.company!.id, cfg.mode);
    res.json({
      success: true,
      config: {
        mode: cfg.mode,
        activeConfigured: cfg.activeConfigured
      },
      defaultVendorRef: makeShotoraVendorRef(req.company!.id),
      vendor: vendorRec ? { id: vendorRec.id, ...vendorRec.data } : null,
      channels: req.company!.workspace.shotoraChannels
    });
  } catch (err) {
    console.error('[Shotora] GET config error:', err);
    res.status(500).json({ success: false, message: 'Unable to load Shotora AI status.' });
  }
});

app.put('/api/tenant/shotora/config', requireAuth, (_req: AuthenticatedRequest, res: Response): void => {
  res.status(403).json({
    success: false,
    message: 'Only Super Admin can configure Shotora AI Partner API keys and Live/Test mode.'
  });
});

app.post('/api/tenant/shotora/test-connection', requireAuth, (_req: AuthenticatedRequest, res: Response): void => {
  res.status(403).json({
    success: false,
    message: 'Only Super Admin can test Partner API keys.'
  });
});

app.post('/api/tenant/shotora/provision', requireAuth, requirePermission('Manage settings', 'Handle enquiries'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const active = getActiveShotoraCreds();
    const company = req.company!;
    const ref = String(req.body?.ref || makeShotoraVendorRef(company.id)).trim();
    const name = String(req.body?.name || company.companyName).trim();
    const industry = String(req.body?.industry || company.industry || '').trim();

    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/.test(ref)) {
      res.status(400).json({ success: false, message: 'Vendor ref must be 1–100 chars (letters, numbers, ., -, :, _) starting with a letter or number.' });
      return;
    }

    let result = await shotoraRequest<{ id?: string; ref?: string; name?: string; industry?: string; deletedAt?: string | null }>('/v1/partner/vendors', {
      method: 'POST',
      body: { ref, name, ...(industry ? { industry } : {}) }
    });

    if (result.status === 409) {
      result = await shotoraRequest(`/v1/partner/vendors/${encodeURIComponent(ref)}`);
    }

    if (!result.ok) {
      res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
        success: false,
        message: result.data?.message || `Shotora AI failed to provision vendor (HTTP ${result.status}).`
      });
      return;
    }

    const vendorPayload = {
      vendorRef: result.data.ref || ref,
      businessId: result.data.id || '',
      name: result.data.name || name,
      industry: result.data.industry || industry,
      mode: active.mode,
      status: result.data.deletedAt ? 'Suspended' : 'Active',
      deletedAt: result.data.deletedAt || '',
      provisionedAt: new Date().toISOString()
    };

    const existing = await getCompanyShotoraVendor(company.id, active.mode);
    const savedRec = existing
      ? await tenantStore.updateRecord(company.id, 'shotora_vendor', existing.id, vendorPayload)
      : await tenantStore.createRecord(company.id, 'shotora_vendor', vendorPayload);

    res.json({
      success: true,
      vendor: savedRec ? { id: savedRec.id, ...savedRec.data } : vendorPayload,
      message: `Vendor "${vendorPayload.name}" provisioned in Shotora AI (${active.mode.toUpperCase()} mode).`
    });
  } catch (err) {
    console.error('[Shotora] Provision error:', err);
    res.status(500).json({ success: false, message: 'Unable to provision Shotora AI vendor.' });
  }
});

app.delete('/api/tenant/shotora/vendor', requireAuth, requirePermission('Manage settings', 'Handle enquiries'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  const vendorRef = String(existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id));
  const result = await shotoraRequest(`/v1/partner/vendors/${encodeURIComponent(vendorRef)}`, { method: 'DELETE' });
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      message: result.data?.message || `Failed to suspend vendor (HTTP ${result.status}).`
    });
    return;
  }
  if (existing) {
    await tenantStore.updateRecord(req.company!.id, 'shotora_vendor', existing.id, {
      ...existing.data,
      status: 'Suspended',
      deletedAt: new Date().toISOString()
    });
  }
  res.json({ success: true, message: `Vendor ${vendorRef} suspended in Shotora AI.` });
});

app.post('/api/tenant/shotora/vendor/restore', requireAuth, requirePermission('Manage settings', 'Handle enquiries'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  const vendorRef = String(existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id));
  const result = await shotoraRequest(`/v1/partner/vendors/${encodeURIComponent(vendorRef)}/restore`, { method: 'POST' });
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      message: result.data?.message || `Failed to restore vendor (HTTP ${result.status}).`
    });
    return;
  }
  if (existing) {
    await tenantStore.updateRecord(req.company!.id, 'shotora_vendor', existing.id, {
      ...existing.data,
      status: 'Active',
      deletedAt: ''
    });
  }
  res.json({ success: true, message: `Vendor ${vendorRef} restored in Shotora AI.` });
});

app.post('/api/tenant/shotora/token', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const staffRef = typeof req.body?.staffRef === 'string' && req.body.staffRef.trim() ? req.body.staffRef.trim() : undefined;
  const result = await shotoraRequest<{ accessToken?: string; expiresIn?: number }>('/v1/partner/token', {
    method: 'POST',
    body: staffRef ? { staffRef } : {}
  });
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      message: result.data?.message || `Unable to mint Shotora AI access token (HTTP ${result.status}).`
    });
    return;
  }
  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  res.json({
    success: true,
    mode: active.mode,
    accessToken: result.data.accessToken,
    expiresIn: result.data.expiresIn ?? 900,
    businessId: existing?.data.businessId || '',
    vendorRef: existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id)
  });
});

app.post('/api/tenant/shotora/staff/sync', requireAuth, requirePermission('Manage employees', 'Handle enquiries'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const { staffRef, firstName, lastName, role } = req.body || {};
  const cleanRef = String(staffRef || '').trim();
  const cleanFirst = String(firstName || '').trim();
  const cleanLast = String(lastName || '').trim();
  const cleanRole = ['OWNER', 'ADMIN', 'AGENT'].includes(String(role || '').toUpperCase())
    ? String(role).toUpperCase()
    : 'AGENT';

  if (!cleanRef || !cleanFirst) {
    res.status(400).json({ success: false, message: 'Staff reference and first name are required.' });
    return;
  }

  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  const vendorRef = String(existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id));

  const upsertStaff = await shotoraRequest(`/v1/partner/staff/${encodeURIComponent(cleanRef)}`, {
    method: 'PUT',
    body: { firstName: cleanFirst, lastName: cleanLast || '-' }
  });
  if (!upsertStaff.ok) {
    res.status(upsertStaff.status >= 400 && upsertStaff.status < 600 ? upsertStaff.status : 502).json({
      success: false,
      message: upsertStaff.data?.message || `Failed to create/update staff in Shotora AI (HTTP ${upsertStaff.status}).`
    });
    return;
  }

  const assignRole = await shotoraRequest(
    `/v1/partner/vendors/${encodeURIComponent(vendorRef)}/staff/${encodeURIComponent(cleanRef)}`,
    {
      method: 'PUT',
      body: { role: cleanRole }
    }
  );
  if (!assignRole.ok) {
    res.status(assignRole.status >= 400 && assignRole.status < 600 ? assignRole.status : 502).json({
      success: false,
      message: assignRole.data?.message || `Staff created but assigning to vendor failed (HTTP ${assignRole.status}).`
    });
    return;
  }

  res.json({
    success: true,
    staffRef: cleanRef,
    role: cleanRole,
    vendorRef,
    message: `${cleanFirst} ${cleanLast} synced to Shotora AI as ${cleanRole}.`
  });
});

app.delete('/api/tenant/shotora/staff/:staffRef', requireAuth, requirePermission('Manage employees', 'Handle enquiries'), async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const staffRef = String(req.params.staffRef || '').trim();
  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  const vendorRef = String(existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id));
  const result = await shotoraRequest(
    `/v1/partner/vendors/${encodeURIComponent(vendorRef)}/staff/${encodeURIComponent(staffRef)}`,
    { method: 'DELETE' }
  );
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      message: result.data?.message || `Failed to remove staff from vendor (HTTP ${result.status}).`
    });
    return;
  }
  res.json({ success: true, message: `Staff ${staffRef} removed from vendor ${vendorRef}.` });
});

app.post('/api/tenant/shotora/messages', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const { customerRef, customerName, conversationId, text, messageId } = req.body || {};
  const msgText = String(text || '').trim();
  if (!msgText) {
    res.status(400).json({ success: false, message: 'Message text is required.' });
    return;
  }
  if (msgText.length > 4000) {
    res.status(400).json({ success: false, message: 'Message text cannot exceed 4,000 characters.' });
    return;
  }

  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  const vendorRef = String(existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id));

  const body: Record<string, unknown> = {
    customer: {
      ref: String(customerRef || `cust_${Date.now()}`).trim(),
      name: String(customerName || 'Customer').trim()
    },
    text: msgText,
    messageId: String(messageId || `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`).slice(0, 200)
  };
  if (conversationId) body.conversationId = String(conversationId);

  const result = await shotoraRequest<{
    conversationId?: string;
    mode?: 'AI' | 'HUMAN';
    reply?: { id: string; text: string } | null;
    handoff?: boolean;
  }>(`/v1/partner/vendors/${encodeURIComponent(vendorRef)}/messages`, {
    method: 'POST',
    body,
    timeoutMs: 65000
  });

  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      message: result.data?.message || `Shotora AI message failed (HTTP ${result.status}).`
    });
    return;
  }

  res.json({
    success: true,
    mode: active.mode,
    conversationId: result.data.conversationId,
    conversationMode: result.data.mode || 'AI',
    reply: result.data.reply ?? null,
    handoff: Boolean(result.data.handoff)
  });
});

app.get('/api/tenant/shotora/usage', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const active = getActiveShotoraCreds();
  const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month) ? req.query.month : '';
  const result = await shotoraRequest<{
    month?: string;
    currency?: string;
    vendors?: Array<{ ref: string; name: string; conversations: number; callMinutes: number; callChargeMinor: number }>;
    totals?: { conversations: number; callMinutes: number; callChargeMinor: number };
  }>(`/v1/partner/usage${month ? `?month=${encodeURIComponent(month)}` : ''}`);
  if (!result.ok) {
    res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({
      success: false,
      mode: active.mode,
      message: result.data?.message || `Unable to fetch Shotora AI usage (HTTP ${result.status}).`
    });
    return;
  }
  const existing = await getCompanyShotoraVendor(req.company!.id, active.mode);
  const myRef = String(existing?.data.vendorRef || makeShotoraVendorRef(req.company!.id));
  const mine = (result.data?.vendors || []).filter((v) => v.ref === myRef);
  const totals = mine.reduce(
    (acc, v) => ({
      conversations: acc.conversations + (Number(v.conversations) || 0),
      callMinutes: acc.callMinutes + (Number(v.callMinutes) || 0),
      callChargeMinor: acc.callChargeMinor + (Number(v.callChargeMinor) || 0)
    }),
    { conversations: 0, callMinutes: 0, callChargeMinor: 0 }
  );
  res.json({
    success: true,
    mode: active.mode,
    usage: {
      month: result.data?.month || month,
      currency: result.data?.currency || 'NGN',
      vendors: mine,
      totals
    }
  });
});

app.get('/api/tenant/shotora/events', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const events = await tenantStore.listRecords(req.company!.id, 'shotora_event');
    res.json({ success: true, events });
  } catch (err) {
    console.error('[Shotora] GET events error:', err);
    res.status(500).json({ success: false, message: 'Unable to load webhook events.' });
  }
});

// Public Shotora AI Webhook Receiver (§6)
app.post('/api/webhooks/shotora', async (req: Request & { rawBody?: string }, res: Response): Promise<void> => {
  const sigHeader = String(req.headers['x-shotora-signature'] || '');
  const eventHeader = String(req.headers['x-shotora-event'] || '');
  const rawBody = req.rawBody || JSON.stringify(req.body || {});
  const cfg = getShotoraConfig();
  const secretsToTry = [
    cfg.mode === 'live' ? cfg.liveWebhookSecret : cfg.testWebhookSecret,
    cfg.mode === 'live' ? cfg.testWebhookSecret : cfg.liveWebhookSecret
  ].filter(Boolean);

  if (secretsToTry.length > 0) {
    const valid = secretsToTry.some((sec) => verifyShotoraSignature(rawBody, sigHeader, sec));
    if (!valid) {
      res.status(401).json({ success: false, message: 'Invalid Shotora webhook signature.' });
      return;
    }
  }

  const evt = req.body || {};
  const evtId = String(evt.id || `evt_${Date.now()}`);
  const evtType = String(evt.type || eventHeader || 'unknown');

  if (seenShotoraWebhookIds.has(evtId)) {
    res.status(200).json({ received: true, duplicate: true });
    return;
  }
  seenShotoraWebhookIds.add(evtId);
  if (seenShotoraWebhookIds.size > 2000) {
    const first = seenShotoraWebhookIds.values().next().value;
    if (first) seenShotoraWebhookIds.delete(first);
  }

  // Reply 2xx quickly per Shotora §6 delivery requirements, then process asynchronously
  res.status(200).json({ received: true, id: evtId });

  setImmediate(async () => {
    try {
      const vendorRef = String(evt.data?.vendorRef || '');
      let targetCompanyId: string | null = null;
      if (vendorRef) {
        const allCompanies = await companyStore.listAllCompanies();
        for (const c of allCompanies) {
          if (makeShotoraVendorRef(c.id) === vendorRef) {
            targetCompanyId = c.id;
            break;
          }
          const vendors = await tenantStore.listRecords(c.id, 'shotora_vendor');
          if (vendors.some((v) => v.data.vendorRef === vendorRef)) {
            targetCompanyId = c.id;
            break;
          }
        }
      }

      if (targetCompanyId) {
        await tenantStore.createRecord(targetCompanyId, 'shotora_event', {
          eventId: evtId,
          type: evtType,
          vendorRef,
          businessId: String(evt.data?.businessId || ''),
          conversationId: String(evt.data?.conversationId || ''),
          reason: String(evt.data?.reason || ''),
          messageRole: String(evt.data?.message?.role || ''),
          messageText: String(evt.data?.message?.text || ''),
          agentName: String(evt.data?.message?.agentName || ''),
          createdAt: String(evt.createdAt || new Date().toISOString())
        });

        if (evtType === 'conversation.handoff' || evtType === 'call.callback_needed') {
          await tenantStore.createRecord(targetCompanyId, 'enquiry', {
            customerName: evt.data?.message?.agentName || 'Shotora AI Customer',
            channel: evtType === 'call.callback_needed' ? 'Phone' : 'Web Chat',
            subject: evtType === 'call.callback_needed'
              ? `Callback Needed (${evt.data?.reason || 'Phone call'})`
              : `AI Handoff Requested (${evt.data?.reason || 'Human agent needed'})`,
            status: 'Open',
            priority: 'High',
            assignedTo: 'Support Desk',
            receivedAt: new Date().toISOString()
          });
        }
      } else if (evtType === 'ping') {
        await adminStore.logAudit({
          actorType: 'system',
          actorEmail: 'shotora-webhook',
          action: 'SHOTORA_WEBHOOK_PING',
          target: evtId,
          details: { createdAt: evt.createdAt },
          ipAddress: 'webhook'
        });
      }
    } catch (err) {
      console.error('[Shotora] Async webhook processing error:', err);
    }
  });
});

// Public Site Config (live logo, site contents & active packages)
app.get('/api/public/site-config', async (_req: Request, res: Response) => {
  try {
    const [settings, packages] = await Promise.all([
      adminStore.getSiteSettings(),
      adminStore.listPackages()
    ]);
    res.json({
      success: true,
      settings,
      packages: packages.filter((p) => p.isActive)
    });
  } catch (err) {
    console.error('[SiteConfig] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to load site configuration.' });
  }
});

// ==================== SUPER ADMIN ROUTES ====================
app.post('/api/admin/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, message: 'Valid admin email and password required.' });
      return;
    }
    const admin = await adminStore.authenticateAdmin(parsed.data.email, parsed.data.password);
    if (!admin) {
      await adminStore.logAudit({
        actorType: 'admin',
        actorEmail: parsed.data.email,
        action: 'ADMIN_LOGIN_FAILED',
        target: 'Admin Portal',
        ipAddress: getClientIp(req)
      });
      res.status(401).json({ success: false, message: 'Invalid admin email or password.' });
      return;
    }

    const token = createAdminToken(admin.id, admin.email);
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: admin.email,
      action: 'ADMIN_LOGIN_SUCCESS',
      target: 'Admin Portal',
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        lastLoginAt: admin.lastLoginAt
      }
    });
  } catch (err) {
    console.error('[AdminLogin] Error:', err);
    res.status(500).json({ success: false, message: 'Admin login failed.' });
  }
});

app.get('/api/admin/me', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const a = req.admin!;
  res.json({
    success: true,
    admin: { id: a.id, name: a.name, email: a.email, role: a.role, lastLoginAt: a.lastLoginAt }
  });
});

app.post('/api/admin/logout', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  await adminStore.logAudit({
    actorType: 'admin',
    actorEmail: req.admin!.email,
    action: 'ADMIN_LOGOUT',
    target: 'Admin Portal',
    ipAddress: getClientIp(req)
  });
  res.json({ success: true, message: 'Admin signed out.' });
});

app.get('/api/admin/overview', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const [companies, packages, payments, auditLogs, settings] = await Promise.all([
      companyStore.listAllCompanies(),
      adminStore.listPackages(),
      adminStore.listPayments(),
      adminStore.listAuditLogs(150),
      adminStore.getSiteSettings()
    ]);

    let submissions: any[] = [];
    if (isPostgresActive()) {
      const subRes = await getPool()!.query(
        'SELECT id, type, payload, created_at FROM submissions ORDER BY created_at DESC LIMIT 100'
      );
      submissions = subRes.rows.map((r: any) => ({
        id: r.id,
        type: r.type,
        timestamp: new Date(r.created_at).toISOString(),
        ...(r.payload || {})
      }));
    } else {
      try {
        submissions = JSON.parse(fs.readFileSync(SUBMISSIONS_FILE, 'utf-8'));
      } catch {
        submissions = [];
      }
    }

    const enrichedUsers = companies.map((c) => {
      const access = computeAccessState(c);
      return {
        ...sanitizeCompany(c),
        access
      };
    });

    const activeSubs = enrichedUsers.filter((u) => u.access.effectiveStatus === 'active').length;
    const trialUsers = enrichedUsers.filter((u) => u.access.effectiveStatus === 'trial').length;
    const limitedUsers = enrichedUsers.filter((u) => u.access.effectiveStatus === 'limited').length;
    const totalRevenue = payments
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const pendingRevenue = payments
      .filter((p) => p.status === 'Pending')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    res.json({
      success: true,
      database: isPostgresActive() ? 'postgresql' : 'json',
      metrics: {
        totalCompanies: enrichedUsers.length,
        activeSubscriptions: activeSubs,
        activeTrials: trialUsers,
        limitedAccounts: limitedUsers,
        totalRevenue,
        pendingRevenue,
        totalPackages: packages.length,
        totalSubmissions: submissions.length
      },
      users: enrichedUsers,
      packages,
      payments,
      auditLogs,
      submissions,
      settings
    });
  } catch (err) {
    console.error('[AdminOverview] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to load admin overview.' });
  }
});

app.patch('/api/admin/users/:id/subscription', requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { mode, tier, billingCycle, trialDays } = req.body || {};
    if (!['activate', 'extend_trial', 'limit'].includes(mode)) {
      res.status(400).json({ success: false, message: 'Invalid subscription update mode.' });
      return;
    }
    const companyId = String(req.params.id);
    const updated = await companyStore.adminUpdateSubscription(companyId, {
      mode,
      tier,
      billingCycle,
      trialDays: trialDays ? Number(trialDays) : 7
    });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Company not found.' });
      return;
    }

    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: `ADMIN_SUBSCRIPTION_${String(mode).toUpperCase()}`,
      target: updated.companyName,
      details: { companyId: updated.id, mode, tier, billingCycle, trialDays },
      ipAddress: getClientIp(req)
    });

    res.json({
      success: true,
      user: { ...sanitizeCompany(updated), access: computeAccessState(updated) }
    });
  } catch (err) {
    console.error('[AdminSubUpdate] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to update company subscription.' });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const companyId = String(req.params.id);
    const existing = await companyStore.findById(companyId);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Company not found.' });
      return;
    }
    await companyStore.deleteCompany(companyId);
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'COMPANY_DELETED',
      target: existing.companyName,
      details: { companyId: existing.id, email: existing.email },
      ipAddress: getClientIp(req)
    });
    res.json({ success: true });
  } catch (err) {
    console.error('[AdminDeleteUser] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete company.' });
  }
});

app.post('/api/admin/packages', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.name) {
      res.status(400).json({ success: false, message: 'Package name is required.' });
      return;
    }
    const pkg = await adminStore.upsertPackage(body);
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: body.id ? 'PACKAGE_UPDATED' : 'PACKAGE_CREATED',
      target: pkg.name,
      details: {
        id: pkg.id,
        weeklyPrice: pkg.weeklyPrice,
        monthlyPrice: pkg.monthlyPrice,
        annualPrice: pkg.annualPrice,
        currency: pkg.currency
      },
      ipAddress: getClientIp(req)
    });
    res.status(201).json({ success: true, package: pkg });
  } catch (err) {
    console.error('[AdminPackage] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to save package.' });
  }
});

app.delete('/api/admin/packages/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const pkgId = String(req.params.id);
    await adminStore.deletePackage(pkgId);
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'PACKAGE_DELETED',
      target: pkgId,
      ipAddress: getClientIp(req)
    });
    res.json({ success: true });
  } catch (err) {
    console.error('[AdminDeletePkg] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete package.' });
  }
});

app.put('/api/admin/site-settings', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await adminStore.updateSiteSettings(req.body || {});
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'SITE_CONTENT_UPDATED',
      target: 'Live Website & Logo',
      details: { updatedKeys: Object.keys(req.body || {}) },
      ipAddress: getClientIp(req)
    });
    res.json({ success: true, settings: updated });
  } catch (err) {
    console.error('[AdminSettings] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to update site settings.' });
  }
});

app.post('/api/admin/payments', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.companyName) {
      res.status(400).json({ success: false, message: 'Company name is required.' });
      return;
    }
    const payment = await adminStore.createPayment({
      companyId: body.companyId || null,
      companyName: body.companyName,
      tier: body.tier || 'scale',
      billingCycle: body.billingCycle || 'monthly',
      amount: Number(body.amount) || 0,
      currency: body.currency || (await adminStore.getSiteSettings()).defaultCurrency || 'NGN',
      status: body.status || 'Paid',
      reference: body.reference,
      method: body.method || 'Bank Transfer'
    });

    if (payment.status === 'Paid' && payment.companyId && ['growth', 'scale', 'enterprise'].includes(payment.tier)) {
      await companyStore.activateSubscription(
        payment.companyId,
        payment.tier as 'growth' | 'scale' | 'enterprise',
        payment.billingCycle
      );
    }

    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'PAYMENT_RECORDED',
      target: payment.companyName,
      details: { amount: payment.amount, currency: payment.currency, status: payment.status, reference: payment.reference },
      ipAddress: getClientIp(req)
    });

    res.status(201).json({ success: true, payment });
  } catch (err) {
    console.error('[AdminPayment] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to record payment.' });
  }
});

app.patch('/api/admin/payments/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = req.body?.status;
    if (!['Paid', 'Pending', 'Failed', 'Refunded'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid payment status.' });
      return;
    }
    const paymentId = String(req.params.id);
    const updated = await adminStore.updatePaymentStatus(paymentId, status);
    if (!updated) {
      res.status(404).json({ success: false, message: 'Payment not found.' });
      return;
    }
    if (status === 'Paid' && updated.companyId && ['growth', 'scale', 'enterprise'].includes(updated.tier)) {
      await companyStore.activateSubscription(
        updated.companyId,
        updated.tier as 'growth' | 'scale' | 'enterprise',
        updated.billingCycle
      );
    }
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'PAYMENT_STATUS_UPDATED',
      target: updated.companyName,
      details: { paymentId: updated.id, status },
      ipAddress: getClientIp(req)
    });
    res.json({ success: true, payment: updated });
  } catch (err) {
    console.error('[AdminPaymentStatus] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to update payment status.' });
  }
});

app.get('/api/admin/smtp', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const cfg = getSmtpConfig();
  res.json({
    success: true,
    configured: Boolean(cfg),
    smtp: cfg
      ? { host: cfg.host, port: cfg.port, from: cfg.from, userSet: Boolean(cfg.user) }
      : { host: 'smtp.postmarkapp.com', port: 587, from: 'info@gopryce.com', userSet: false }
  });
});

app.put('/api/admin/smtp', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const host = String(body.host || '').trim();
    const port = Number(body.port || 587);
    const user = String(body.user || '').trim();
    const pass = String(body.pass || '').trim();
    const from = String(body.from || 'info@gopryce.com').trim();
    if (!host || !user || !pass) {
      res.status(400).json({ success: false, message: 'SMTP host, user, and password are required.' });
      return;
    }
    await saveSmtpToDb({ host, port, user, pass, from });
    const verify = await verifySmtpConnection();
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'SMTP_CONFIG_UPDATED',
      target: `${host}:${port}`,
      details: { from, verified: verify.ok, error: verify.error },
      ipAddress: getClientIp(req)
    });
    res.json({
      success: true,
      verified: verify.ok,
      message: verify.ok
        ? `SMTP saved and verified against ${host}:${port}!`
        : `SMTP saved, but verification returned: ${verify.error}`
    });
  } catch (err) {
    console.error('[AdminSMTP] Error:', err);
    res.status(500).json({ success: false, message: 'Failed to save SMTP configuration.' });
  }
});

app.post('/api/admin/test-email', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const to = String(req.body?.to || req.admin!.email).trim();
  const verify = await verifySmtpConnection();
  if (!verify.ok) {
    res.status(400).json({ success: false, message: verify.error || 'SMTP verification failed.' });
    return;
  }
  const result = await sendEmail({
    to,
    subject: 'Pryce Postmark SMTP Verification Email',
    text: 'Your Postmark SMTP integration on gopryce.com is connected and working properly.',
    html: '<p>Your <strong>Postmark SMTP</strong> integration on <strong>gopryce.com</strong> is connected and working properly.</p>',
    template: 'admin_test_email'
  });
  await adminStore.logAudit({
    actorType: 'admin',
    actorEmail: req.admin!.email,
    action: result.ok ? 'SMTP_TEST_SENT' : 'SMTP_TEST_FAILED',
    target: to,
    details: { messageId: result.messageId, error: result.error },
    ipAddress: getClientIp(req)
  });
  if (!result.ok) {
    res.status(500).json({ success: false, message: result.error || 'Failed to send test email.' });
    return;
  }
  res.json({ success: true, message: `Test email sent to ${to} via Postmark SMTP.`, messageId: result.messageId });
});

app.get('/api/submissions', async (_req: Request, res: Response) => {
  if (isPostgresActive()) {
    try {
      const result = await getPool()!.query(
        'SELECT id, type, payload, created_at FROM submissions ORDER BY created_at DESC LIMIT 200'
      );
      res.json({ success: true, count: result.rows.length, data: result.rows });
      return;
    } catch (err) {
      console.error('[Submissions] Error reading from PostgreSQL:', err);
    }
  }
  try {
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
    const data = JSON.parse(raw);
    res.json({ success: true, count: data.length, data });
  } catch {
    res.json({ success: true, count: 0, data: [] });
  }
});

// ---------------------------------------------------------------------------
// PRD v1.0 Modules: Pryce Advisor (ADV-1..7), Prepaid Ad Wallet
// & Double-Entry Kobo Ledger (MON-1..8), KYB/Consent (ACC-2, ACC-5), Phase 2
// Media Configurator (MED-1..7, OPS-2), Pryce Reach (RCH-1..4), Pryce Loyalty
// (LOY-1..6), Restricted-Category Queue (ADM-4) & Partner Gateway (ADM-1)
// ---------------------------------------------------------------------------

// Pryce Advisor (Public free consultation + Authenticated workspace + Expert Review Desk)
app.post('/api/public/advisor', rateLimit('advisor', 10, 24 * 60 * 60 * 1000), async (req: Request, res: Response) => {
  try {
    const intake = req.body || {};
    if (!intake.businessName || !intake.industry) {
      res.status(400).json({ success: false, message: 'Business name and industry are required.' });
      return;
    }
    const session = await prdStore.createAdvisorSession(intake, null);
    res.status(201).json({ success: true, session });
  } catch (err: any) {
    console.error('[Advisor] Public error:', err);
    res.status(500).json({ success: false, message: err.message || 'Unable to generate Advisor plan.' });
  }
});

app.get('/api/tenant/advisor', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const sessions = await prdStore.listAdvisorSessions(req.company!.id);
  res.json({ success: true, sessions });
});

app.post('/api/tenant/advisor', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const intake = {
      businessName: req.company!.companyName,
      industry: req.company!.industry || 'General Commerce',
      email: req.company!.email,
      phone: req.company!.phone || '',
      ...req.body
    };
    const session = await prdStore.createAdvisorSession(intake, req.company!.id);
    res.status(201).json({ success: true, session });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Unable to generate Advisor plan.' });
  }
});

app.post('/api/tenant/advisor/:id/request-expert', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await prdStore.updateAdvisorStatus(String(req.params.id), { status: 'expert_requested' });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Advisor plan not found.' });
      return;
    }
    res.json({ success: true, session: updated, message: 'Submitted to Pryce Strategist Desk for expert review.' });
  } catch (err: any) {
    res.status(409).json({ success: false, message: err.message });
  }
});

app.get('/api/admin/advisor', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  const sessions = await prdStore.listAdvisorSessions();
  res.json({ success: true, sessions });
});

app.patch('/api/admin/advisor/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { status, expertNotes, expectedVersion } = req.body || {};
    const updated = await prdStore.updateAdvisorStatus(String(req.params.id), {
      status: status || 'expert_reviewed',
      expertNotes: typeof expertNotes === 'string' ? expertNotes : undefined,
      reviewedBy: req.admin!.email,
      expectedVersion: expectedVersion !== undefined ? Number(expectedVersion) : undefined
    });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Advisor session not found.' });
      return;
    }
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'ADVISOR_EXPERT_REVIEWED',
      target: updated.businessName || updated.id,
      details: { status: updated.status, version: updated.version },
      ipAddress: getClientIp(req)
    });
    res.json({ success: true, session: updated, message: 'Advisor plan marked as Expert Reviewed.' });
  } catch (err: any) {
    const isConflict = String(err.message || '').startsWith('VERSION_CONFLICT');
    res.status(isConflict ? 409 : 500).json({ success: false, message: err.message });
  }
});

// Prepaid Ad Wallet & Integer-Kobo Ledger (BIL-4, MON-1..4, MON-8)
app.get('/api/tenant/wallet', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const wallet = await prdStore.getWallet(req.company!.id);
  res.json({ success: true, wallet });
});

app.post('/api/tenant/wallet/entry', requireAuth, requirePermission('Manage billing', 'Manage campaigns'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { entryType, amountNaira, idempotencyKey, description, reference, includeVat } = req.body || {};
    if (!['topup', 'hold', 'release', 'spend', 'mgmt_fee', 'refund', 'deposit'].includes(String(entryType))) {
      res.status(400).json({ success: false, message: 'Invalid wallet entry type.' });
      return;
    }
    const amountKobo = Math.round((Number(amountNaira) || 0) * 100);
    if (amountKobo <= 0) {
      res.status(400).json({ success: false, message: 'Amount must be greater than zero.' });
      return;
    }
    const vatKobo = includeVat ? calcVatKobo(amountKobo) : 0;
    const key = String(idempotencyKey || `wl_${req.company!.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    const result = await prdStore.postWalletEntry({
      companyId: req.company!.id,
      idempotencyKey: key,
      entryType,
      amountKobo,
      vatKobo,
      reference: reference ? String(reference) : undefined,
      description: String(description || `${entryType} transaction`)
    });
    const wallet = await prdStore.getWallet(req.company!.id);
    res.json({
      success: true,
      duplicate: result.duplicate,
      wallet,
      message: result.duplicate ? 'Duplicate request ignored.' : `Wallet ${entryType} recorded in your Ad Wallet.`
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Wallet transaction failed.' });
  }
});

// KYB / CAC Verification & NDPA Consent / DPA / Global Opt-Out (ACC-2, ACC-5, INT-10)
app.get('/api/tenant/kyb', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const [kyb, consents] = await Promise.all([
    prdStore.getKyb(req.company!.id),
    prdStore.listConsents(req.company!.id)
  ]);
  res.json({ success: true, kyb, consents });
});

app.put('/api/tenant/kyb', requireAuth, requirePermission('Manage settings'), async (req: AuthenticatedRequest, res: Response) => {
  const { rcNumber, businessType, tin, registeredName, documentUrl, documents } = req.body || {};
  const cleanDocs = Array.isArray(documents)
    ? documents
        .slice(0, 6)
        .filter((d: any) => d && typeof d.dataUrl === 'string' && /^data:(image\/(png|jpeg|jpg|webp)|application\/pdf);base64,/i.test(d.dataUrl))
        .map((d: any) => ({
          id: String(d.id || `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
          label: String(d.label || 'CAC / KYB Document').slice(0, 80),
          fileName: String(d.fileName || 'document').slice(0, 120),
          mimeType: String(d.mimeType || 'image/jpeg').slice(0, 60),
          dataUrl: String(d.dataUrl),
          uploadedAt: String(d.uploadedAt || new Date().toISOString())
        }))
    : undefined;
  const primaryDocUrl = String(documentUrl || cleanDocs?.[0]?.dataUrl || '').trim();
  const kyb = await prdStore.upsertKyb(req.company!.id, {
    rcNumber: String(rcNumber || '').trim(),
    businessType: String(businessType || 'Limited Liability (RC)').trim(),
    tin: String(tin || '').trim(),
    registeredName: String(registeredName || req.company!.companyName).trim(),
    documentUrl: primaryDocUrl,
    documents: cleanDocs,
    status: 'pending'
  });
  res.json({ success: true, kyb, message: 'KYB / CAC details and uploaded documents submitted for verification.' });
});

app.post('/api/tenant/consents', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { recordType, lawfulBasis, contactIdentifier, details } = req.body || {};
  if (!['dpa', 'list_upload', 'opt_out'].includes(String(recordType))) {
    res.status(400).json({ success: false, message: 'Invalid consent record type.' });
    return;
  }
  const rec = await prdStore.addConsent(req.company!.id, {
    recordType,
    lawfulBasis: String(lawfulBasis || 'Explicit Consent (NDPA 2023)'),
    contactIdentifier: String(contactIdentifier || ''),
    details: details || {}
  });
  res.status(201).json({ success: true, record: rec, message: 'NDPA consent / opt-out record logged.' });
});

app.patch('/api/admin/kyb/:companyId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const { status, notes } = req.body || {};
  const kyb = await prdStore.upsertKyb(String(req.params.companyId), {
    status: status === 'verified' ? 'verified' : status === 'rejected' ? 'rejected' : 'pending',
    notes: String(notes || ''),
    verifiedBy: req.admin!.email
  });
  res.json({ success: true, kyb, message: `KYB status updated to ${status}.` });
});

// Phase 2 Outdoor & Broadcast Media Configurator & 48h Slot Holds (MED-1..7, OPS-2)
app.get('/api/public/media-inventory', async (_req: Request, res: Response) => {
  const inventory = await prdStore.listMediaInventory();
  res.json({ success: true, inventory });
});

app.get('/api/tenant/media/bookings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const [inventory, bookings] = await Promise.all([
    prdStore.listMediaInventory(),
    prdStore.listMediaBookings(req.company!.id)
  ]);
  res.json({ success: true, inventory, bookings });
});

app.post('/api/tenant/media/bookings', requireAuth, requirePermission('Manage campaigns', 'Manage billing'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { itemIds, flightStart, flightEnd } = req.body || {};
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      res.status(400).json({ success: false, message: 'Select at least one media slot.' });
      return;
    }
    const booking = await prdStore.createMediaBooking(
      req.company!.id,
      itemIds.map(String),
      String(flightStart || new Date().toISOString().slice(0, 10)),
      String(flightEnd || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10))
    );
    res.status(201).json({
      success: true,
      booking,
      message: 'Media basket submitted! Slots are held for 48 hours pending media buyer confirmation.'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Unable to submit media basket.' });
  }
});

// Pryce Reach B2B Outreach (RCH-1..4 — zero raw list export)
app.get('/api/tenant/reach', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const campaigns = await prdStore.listReachCampaigns(req.company!.id);
  res.json({ success: true, campaigns });
});

app.post('/api/tenant/reach', requireAuth, requirePermission('Manage campaigns'), async (req: AuthenticatedRequest, res: Response) => {
  const { name, industry, state, lga, targetCount, sequenceSteps } = req.body || {};
  if (!name || !industry || !state) {
    res.status(400).json({ success: false, message: 'Campaign name, target industry, and state are required.' });
    return;
  }
  const campaign = await prdStore.createReachCampaign(req.company!.id, {
    name: String(name),
    industry: String(industry),
    state: String(state),
    lga: lga ? String(lga) : 'All LGAs',
    targetCount: Number(targetCount) || 500,
    sequenceSteps: Array.isArray(sequenceSteps) && sequenceSteps.length > 0 ? sequenceSteps : ['Email', 'ShotoraAI Call', 'DND SMS', 'WhatsApp (Opt-in Only)']
  });
  res.status(201).json({ success: true, campaign, message: 'Pryce Reach B2B outreach campaign launched (NDPA compliant, zero raw export).' });
});

// Pryce Loyalty White-Label Token Engine (LOY-1..6, OPS-4)
app.get('/api/tenant/loyalty', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const data = await prdStore.getLoyalty(req.company!.id, req.company!.companyName);
  res.json({ success: true, ...data });
});

app.put('/api/tenant/loyalty', requireAuth, requirePermission('Manage campaigns', 'Manage settings'), async (req: AuthenticatedRequest, res: Response) => {
  await prdStore.updateLoyaltyProgram(req.company!.id, req.body || {});
  const data = await prdStore.getLoyalty(req.company!.id, req.company!.companyName);
  res.json({ success: true, ...data, message: 'Loyalty token rules updated.' });
});

app.post('/api/tenant/loyalty/events', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { customerPhone, entryType, tokens, receiptRef, channel } = req.body || {};
    if (!customerPhone || !['earn', 'redeem'].includes(String(entryType))) {
      res.status(400).json({ success: false, message: 'Customer phone and valid event type (earn/redeem) are required.' });
      return;
    }
    const event = await prdStore.postLoyaltyEvent(req.company!.id, {
      customerPhone: String(customerPhone),
      entryType,
      tokens: Number(tokens) || 10,
      receiptRef: receiptRef ? String(receiptRef) : undefined,
      channel: channel ? String(channel) : 'whatsapp'
    });
    const data = await prdStore.getLoyalty(req.company!.id, req.company!.companyName);
    res.status(201).json({ success: true, event, ...data, message: `Loyalty ${entryType} recorded.` });
  } catch (err: any) {
    res.status(409).json({ success: false, message: err.message });
  }
});

// Restricted-Category Compliance Review Queue (ADM-4: loans, betting, health, alcohol)
app.get('/api/tenant/restricted-reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const reviews = await prdStore.listRestrictedReviews(req.company!.id);
  res.json({ success: true, reviews });
});

app.post('/api/tenant/restricted-reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  const { campaignTitle, category, arconRef, nafdacRef } = req.body || {};
  if (!campaignTitle || !category) {
    res.status(400).json({ success: false, message: 'Campaign title and restricted category are required.' });
    return;
  }
  const review = await prdStore.createRestrictedReview({
    companyId: req.company!.id,
    companyName: req.company!.companyName,
    campaignTitle: String(campaignTitle),
    category: String(category),
    arconRef: String(arconRef || ''),
    nafdacRef: String(nafdacRef || '')
  });
  res.status(201).json({ success: true, review, message: 'Submitted to Pryce Compliance Desk for pre-launch review.' });
});

app.get('/api/admin/restricted-reviews', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  const reviews = await prdStore.listRestrictedReviews();
  res.json({ success: true, reviews });
});

app.patch('/api/admin/restricted-reviews/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  const { status, reviewerNotes } = req.body || {};
  const review = await prdStore.resolveRestrictedReview(
    String(req.params.id),
    status === 'approved' ? 'approved' : 'rejected',
    req.admin!.email,
    String(reviewerNotes || '')
  );
  if (!review) {
    res.status(404).json({ success: false, message: 'Compliance review not found.' });
    return;
  }
  res.json({ success: true, review, message: `Restricted campaign ${status}.` });
});

// Super Admin Unified Partner Integration Gateway (ADM-1, INT-1, INT-4, INT-7)
app.get('/api/admin/integrations', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  const integrations = await prdStore.listPartnerIntegrations();
  res.json({ success: true, definitions: PARTNER_DEFINITIONS, integrations });
});

app.put('/api/admin/integrations/:partnerId', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { mode, config } = req.body || {};
    const saved = await prdStore.savePartnerIntegration(String(req.params.partnerId), { mode, config });
    await adminStore.logAudit({
      actorType: 'admin',
      actorEmail: req.admin!.email,
      action: 'PARTNER_INTEGRATION_UPDATED',
      target: saved.displayName || saved.partnerId,
      details: { mode: saved.mode, healthStatus: saved.healthStatus },
      ipAddress: getClientIp(req)
    });
    res.json({ success: true, integration: saved, message: `${saved.displayName} saved (${saved.mode.toUpperCase()} mode).` });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Serve the built client (production / Docker). Override location with CLIENT_DIST_DIR.
const CLIENT_DIST_DIR = process.env.CLIENT_DIST_DIR
  ? path.resolve(process.env.CLIENT_DIST_DIR)
  : path.join(__dirname, '../../client/dist');
if (fs.existsSync(path.join(CLIENT_DIST_DIR, 'index.html'))) {
  app.use(express.static(CLIENT_DIST_DIR, { index: false }));
  app.get(/^(?!\/api(\/|$)).*/, (_req: Request, res: Response) => {
    res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
  log.info(`Serving client from ${CLIENT_DIST_DIR}`);
}

function logStartupConfig() {
  log.info('Starting', {
    NODE_ENV: process.env.NODE_ENV ?? '(unset)',
    PORT,
    LOG_LEVEL: logLevelName(),
    DATA_DIR,
    CLIENT_DIST_DIR,
    clientBuildFound: fs.existsSync(path.join(CLIENT_DIST_DIR, 'index.html')),
    AUTH_SECRET: process.env.AUTH_SECRET ? 'set' : 'unset (using built-in default)'
  });
  if (!process.env.AUTH_SECRET) {
    log.warn('AUTH_SECRET is not set; tokens are signed with the default secret from the source code.');
  }
}

async function startServer() {
  logStartupConfig();
  await initDatabase();
  await loadSmtpFromDb();
  await loadShotoraConfigFromDb();
  await adminStore.bootstrapDefaults();
  await prdStore.bootstrapDefaults();
  app.listen(PORT, () => {
    log.info(`Listening on http://0.0.0.0:${PORT} (storage: ${isPostgresActive() ? 'PostgreSQL' : 'JSON files'})`);
  });
}

process.on('unhandledRejection', (reason) => log.error('Unhandled promise rejection', describeError(reason)));

startServer().catch((err) => {
  log.error('Fatal error during startup', describeError(err));
  process.exit(1);
});
