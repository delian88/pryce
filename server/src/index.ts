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

const newsletterSchema = z.object({
  email: z.string().email('Invalid email address')
});

// Routes
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'online',
    company: 'Pryce Intercontinental Services Ltd',
    tagline: 'Agile Outsourcing and Customer Experience Partner',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/info', (req: Request, res: Response) => {
  res.json({
    companyName: 'Pryce Intercontinental Services Ltd',
    shortName: 'Pryce',
    about: 'Pryce Intercontinental Services Ltd (Pryce) is an agile outsourcing and customer experience partner built for modern enterprises. We help ambitious organizations streamline operations, reduce overhead, and accelerate revenue through dedicated multilingual teams and data-driven workflows.',
    whyPartner: [
      {
        title: 'Marketing-Led Growth',
        description: 'From demand generation and brand positioning to digital campaign execution, we drive qualified attention straight into your revenue funnel.'
      },
      {
        title: 'Commercial Precision',
        description: 'Gain immediate access to trained sales and marketing specialists aligned with your revenue targets, conversion KPIs, and brand standards from day one.'
      },
      {
        title: 'Tailored Go-To-Market Execution',
        description: 'No generic playbooks. We build custom outreach sequences, marketing funnels, and sales scripts calibrated to your exact market and buyer persona.'
      },
      {
        title: 'Agile Commercial Scaling',
        description: 'Deploy or expand dedicated marketing squads and sales reps rapidly for product launches, new territory entries, and seasonal campaigns without fixed payroll overhead.'
      }
    ],
    solutions: [
      {
        id: 'integrated-sales',
        title: 'Integrated B2B & B2C Sales',
        summary: 'Accelerate pipeline velocity and revenue conversion with end-to-end inside sales teams trained in lead qualification, outbound acquisition, consultative closing, and account growth.'
      },
      {
        id: 'marketing-outsourcing',
        title: 'Marketing Outsourcing',
        badge: 'Flagship Offering',
        summary: 'Outsource your full-funnel marketing operations—from digital campaigns, content, and brand activation to lead generation and performance analytics—for consistent market visibility.'
      },
      {
        id: 'sales-rep-outsourcing',
        title: 'Business Development Agents / Sales Rep Outsourcing',
        summary: 'Deploy dedicated, brand-trained Business Development Representatives (BDRs) and field or remote sales reps to prospect new territories, book high-intent meetings, and expand market share.'
      },
      {
        id: 'omnichannel-cx',
        title: 'Omnichannel CX & Retention',
        summary: 'Deliver unified, personalized customer engagement across digital, voice, and messaging channels to maximize customer lifetime value and brand loyalty.'
      },
      {
        id: 'commercial-consulting',
        title: 'Commercial & CX Consulting',
        summary: 'Audit your marketing-to-sales funnel, eliminate conversion bottlenecks, and optimize revenue operations through data-backed strategy and QA frameworks.'
      }
    ],
    contactDetails: {
      email: 'info@pryceintercontinental.com',
      contactPhone: '+1 (800) 582-7923',
      headquarters: 'Intercontinental Business Gateway, Prime Tower Suite 400',
      operatingHours: '24/7 Multilingual Support & Global Commercial Coverage'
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
