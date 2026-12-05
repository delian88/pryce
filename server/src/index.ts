import express, { Request, Response } from 'express';
import cors from 'cors';
import { z } from 'zod';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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
