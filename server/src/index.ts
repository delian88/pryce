import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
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

// Persistent submissions file path (override with DATA_DIR, e.g. a mounted volume)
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

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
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
  const company = companyStore.findById(verified.sub);
  if (!company) {
    res.status(401).json({ success: false, message: 'Company account not found.' });
    return;
  }
  req.company = company;
  next();
}

function saveSubmission(type: string, data: any) {
  try {
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
    const list = JSON.parse(raw);
    const item = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type,
      timestamp: new Date().toISOString(),
      ...data
    };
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
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'online',
    company: 'Pryce Intercontinental Services Ltd',
    tagline: 'All-in-One Marketing, Sales & ShotoraAI Subscription Platform',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/info', (req: Request, res: Response) => {
  res.json({
    companyName: 'Pryce Intercontinental Services Ltd',
    shortName: 'Pryce',
    tagline: 'All-in-One Marketing, Sales & Integrated ShotoraAI Subscription Platform',
    about: 'Pryce Intercontinental Services Ltd (Pryce) is a full-stack Marketing-as-a-Service (MaaS) and commercial execution platform providing KYM-vetted marketers, brand & CRM training, AI marketing tools, commercial ERP, and integrated ShotoraAI omnichannel customer care under one subscription.',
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

app.post('/api/contact', (req: Request, res: Response): void => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = saveSubmission('contact', parsed.data);
  res.status(201).json({
    success: true,
    message: 'Thank you for reaching out to Pryce. Our commercial director will contact you within 24 hours.',
    submissionId: saved?.id
  });
});

app.post('/api/subscribe', (req: Request, res: Response): void => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = saveSubmission('subscription', parsed.data);
  res.status(201).json({
    success: true,
    message: 'Your Pryce subscription proposal request has been received. Our commercial director will contact you within 24 hours.',
    submissionId: saved?.id
  });
});

app.post('/api/evaluation', (req: Request, res: Response): void => {
  const parsed = evaluationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = saveSubmission('evaluation', parsed.data);
  res.status(201).json({
    success: true,
    message: 'Your Free Commercial & CX Evaluation request has been received. Our solutions team is generating your tailored operational blueprint.',
    submissionId: saved?.id
  });
});

app.post('/api/newsletter', (req: Request, res: Response): void => {
  const parsed = newsletterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, errors: parsed.error.flatten() });
    return;
  }
  const saved = saveSubmission('newsletter', parsed.data);
  res.status(200).json({
    success: true,
    message: 'Successfully subscribed to Pryce Strategic Insights.',
    submissionId: saved?.id
  });
});

// Auth & Company Dashboard Routes (7-day full trial -> 2 modules until subscribed)
app.post('/api/auth/register', (req: Request, res: Response): void => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid registration details',
      errors: parsed.error.flatten()
    });
    return;
  }

  const existing = companyStore.findByEmail(parsed.data.email);
  if (existing) {
    res.status(409).json({
      success: false,
      message: 'A company account with this email already exists. Please log in.'
    });
    return;
  }

  const company = companyStore.create(parsed.data);
  const token = createAuthToken(company.id, company.email);
  const access = computeAccessState(company);

  saveSubmission('company_registration', {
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
});

app.post('/api/auth/login', (req: Request, res: Response): void => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: parsed.error.issues[0]?.message || 'Invalid login credentials'
    });
    return;
  }

  const company = companyStore.findByEmail(parsed.data.email);
  if (!company) {
    res.status(401).json({
      success: false,
      message: 'No company account found for this email. Please register first or use a demo account.'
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

app.post('/api/dashboard/subscribe', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
  const parsed = activateSubscriptionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Please select a valid subscription tier and billing cycle.'
    });
    return;
  }

  const updated = companyStore.update(req.company!.id, (c) => ({
    ...c,
    subscriptionStatus: 'active',
    subscriptionTier: parsed.data.tier,
    billingCycle: parsed.data.billingCycle,
    subscribedAt: new Date().toISOString()
  }));

  if (!updated) {
    res.status(404).json({ success: false, message: 'Company not found.' });
    return;
  }

  saveSubmission('subscription_activated', {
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
});

app.post('/api/dashboard/workspace/:moduleId', requireAuth, (req: AuthenticatedRequest, res: Response): void => {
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

  const body = req.body || {};
  const updated = companyStore.update(req.company!.id, (c) => {
    const next = { ...c, workspace: { ...c.workspace } };
    if (moduleId === 'recruitment-kym' && body.name) {
      const idx = next.workspace.marketers.length + 1;
      const code = c.companyName.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 4) || 'PRYC';
      next.workspace.marketers = [
        {
          id: `mkt_${Date.now()}`,
          name: String(body.name).trim(),
          role: String(body.role || 'Field Marketer').trim(),
          territory: String(body.territory || 'Regional').trim(),
          kymStatus: 'Pending',
          qrId: `PRYCE-${code}-${String(idx).padStart(3, '0')}`
        },
        ...next.workspace.marketers
      ];
    } else if (moduleId === 'crm-erp' && body.clientName) {
      next.workspace.leads = [
        {
          id: `lead_${Date.now()}`,
          clientName: String(body.clientName).trim(),
          channel: body.channel || 'Field Marketer',
          stage: body.stage || 'New',
          value: Number(body.value) || 0,
          assignedTo: String(body.assignedTo || next.workspace.marketers[0]?.name || 'Unassigned')
        },
        ...next.workspace.leads
      ];
    } else if (moduleId === 'marketing-tools' && body.name) {
      next.workspace.campaigns = [
        {
          id: `cmp_${Date.now()}`,
          name: String(body.name).trim(),
          tool: body.tool || 'AI Digital Engine',
          status: 'Active',
          reach: String(body.reach || 'Targeted audience')
        },
        ...next.workspace.campaigns
      ];
    } else if (moduleId === 'inventory-movement' && body.product) {
      const stock = Number(body.warehouseStock) || 0;
      next.workspace.inventory = [
        {
          id: `inv_${Date.now()}`,
          sku: String(body.sku || `SKU-${Date.now().toString().slice(-4)}`).trim(),
          product: String(body.product).trim(),
          warehouseStock: stock,
          allocatedToMarketers: Number(body.allocatedToMarketers) || 0,
          status: stock < 50 ? 'Low Stock' : 'Healthy'
        },
        ...next.workspace.inventory
      ];
    }
    return next;
  });

  res.status(201).json({
    success: true,
    company: updated ? sanitizeCompany(updated) : null,
    access: updated ? computeAccessState(updated) : access
  });
});

app.get('/api/submissions', (req: Request, res: Response) => {
  try {
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf-8');
    res.json({ success: true, count: JSON.parse(raw).length, data: JSON.parse(raw) });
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
  // SPA fallback: any non-API GET returns index.html so client-side routes work
  app.get(/^(?!\/api(\/|$)).*/, (req: Request, res: Response) => {
    res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
  });
  console.log(`[Pryce Backend API] Serving client from ${CLIENT_DIST_DIR}`);
}

app.listen(PORT, () => {
  console.log(`[Pryce Backend API] Running on http://localhost:${PORT}`);
});
