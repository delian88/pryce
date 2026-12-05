import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getPool, initDatabase, isPostgresActive } from './db.js';
import {
  ALL_MODULES,
  CompanyRecord,
  CompanyStore,
  ModuleId,
  computeAccessState,
  createAuthToken,
  sanitizeCompany,
  verifyAuthToken,
  verifyPassword
} from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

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

interface AuthenticatedRequest extends Request {
  company?: CompanyRecord;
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
  billingCycle: z.enum(['monthly', 'annual']).default('monthly'),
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
  billingCycle: z.enum(['monthly', 'annual']).default('monthly')
});

// Routes
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'online',
    company: 'Pryce Intercontinental Services Ltd',
    tagline: 'All-in-One Marketing, Sales & ShotoraAI Subscription Platform',
    database: isPostgresActive() ? 'postgresql' : 'json',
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

    const company = await companyStore.create(parsed.data);
    const token = createAuthToken(company.id, company.email);
    const access = computeAccessState(company);

    await saveSubmission('company_registration', {
      companyId: company.id,
      companyName: company.companyName,
      contactName: company.contactName,
      email: company.email,
      industry: company.industry
    });

    res.status(201).json({
      success: true,
      message: 'Company registered! Your 7-day full-access trial for all 6 modules is now active.',
      token,
      company: sanitizeCompany(company),
      access
    });
  } catch (err) {
    console.error('[Register] Error:', err);
    res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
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
      res.status(401).json({
        success: false,
        message: 'No company account found for this email. Please register your company first.'
      });
      return;
    }
    if (!verifyPassword(parsed.data.password, company.passwordHash)) {
      res.status(401).json({
        success: false,
        message: 'Incorrect password. Please try again.'
      });
      return;
    }

    const token = createAuthToken(company.id, company.email);
    const access = computeAccessState(company);

    res.json({
      success: true,
      token,
      company: sanitizeCompany(company),
      access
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
    access
  });
});

app.post('/api/dashboard/subscribe', requireAuth, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

// Serve the built client (production / Docker). Override location with CLIENT_DIST_DIR.
const CLIENT_DIST_DIR = process.env.CLIENT_DIST_DIR
  ? path.resolve(process.env.CLIENT_DIST_DIR)
  : path.join(__dirname, '../../client/dist');
if (fs.existsSync(path.join(CLIENT_DIST_DIR, 'index.html'))) {
  app.use(express.static(CLIENT_DIST_DIR, { index: false }));
  app.get(/^(?!\/api(\/|$)).*/, (_req: Request, res: Response) => {
    res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
  console.log(`[Pryce Backend API] Serving client from ${CLIENT_DIST_DIR}`);
}

async function startServer() {
  await initDatabase();
  app.listen(PORT, () => {
    console.log(`[Pryce Backend API] Running on http://localhost:${PORT}`);
  });
}

startServer();
