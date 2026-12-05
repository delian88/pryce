export interface WhyPartnerItem {
  id: string;
  number: string;
  title: string;
  description: string;
  iconName: string;
}

export interface SolutionCard {
  id: string;
  slug: string;
  title: string;
  badge?: string;
  summary: string;
  iconName: string;
  deliverables?: string[];
}

export interface SubscriptionPillarItem {
  code?: string;
  title: string;
  description: string;
}

export interface SubscriptionPillar {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  summary: string;
  overview: string;
  iconName: string;
  badge?: string;
  items: SubscriptionPillarItem[];
}

export interface LifecycleStep {
  step: string;
  title: string;
  description: string;
  bullets?: { label: string; detail: string }[];
}

export interface PricingTier {
  id: 'growth' | 'scale' | 'enterprise';
  name: string;
  badge?: string;
  teamSize: string;
  tagline: string;
  popular?: boolean;
  monthlyLabel: string;
  annualNote: string;
  ctaLabel: string;
  highlights: {
    category: string;
    detail: string;
  }[];
}

export interface FeatureMatrixGroup {
  groupTitle: string;
  rows: {
    feature: string;
    growth: string;
    scale: string;
    enterprise: string;
  }[];
}

export const siteMetadata = {
  name: 'Pryce Intercontinental Services Ltd',
  shortName: 'Pryce',
  tagline: 'All-in-One Marketing, Sales & ShotoraAI Subscription Platform',
  footerTagline:
    'Pryce Intercontinental Services Ltd — All-in-one marketing outsourcing, integrated B2B & B2C sales, KYM-vetted business development reps, commercial ERP tools, and ShotoraAI-integrated customer care.',
  description:
    'Subscribe to Pryce for KYM-vetted marketers, brand & CRM training, AI digital marketing, social media, email, e-brochures, CRM, inventory, commission management, and integrated ShotoraAI customer care.',
  phone: '+1 (800) 582-7923',
  email: 'info@pryceintercontinental.com',
  address: 'Intercontinental Business Gateway, Prime Tower Suite 400',
  year: new Date().getFullYear()
};

export const heroContent = {
  badgeLeft: 'Marketing-as-a-Service (MaaS)',
  badgeRight: 'Powered by Integrated ShotoraAI',
  headlinePrefix: 'Your Entire Marketing, Sales &',
  rotatingKeywords: [
    'AI Customer Care Engine',
    'KYM-Vetted Marketers',
    'AI Marketing Suite',
    'Commercial ERP & CRM',
    'ShotoraAI Call Center'
  ],
  headlineSuffix: '—In One Subscription',
  subheadline:
    'Stop stitching together disconnected agencies, unvetted freelancers, and scattered software. Pryce equips your business with KYM-verified, brand-trained marketers, AI digital marketing & social media tools, CRM, inventory and commission management, plus integrated ShotoraAI omnichannel customer care under one predictable subscription.',
  callout:
    'Pryce Intercontinental Services Ltd (Pryce) is a full-stack Marketing-as-a-Service (MaaS) platform that unifies vetted human talent, AI marketing automation, commercial ERP governance, and 24/7 ShotoraAI customer care.',
  primaryCta: 'Start Your Subscription',
  secondaryCta: 'See How Pryce Works',
  metrics: [
    { value: '99.5%', label: 'Platform & AI Uptime' },
    { value: '7–10 Days', label: 'KYM Cohort Deployment' },
    { value: '< 5 sec', label: 'ShotoraAI Response' }
  ]
};

export const aboutContent = {
  badge: 'What Is Pryce?',
  title: 'A Full-Stack Marketing-as-a-Service (MaaS) & Commercial Execution Platform',
  lead: 'Pryce Intercontinental Services Ltd (Pryce) operates as a comprehensive Marketing-as-a-Service (MaaS) and commercial growth subscription platform built for modern businesses.',
  body: 'Through a single monthly subscription, we provide Know Your Marketer (KYM) screened and product-trained marketers, an AI-driven marketing suite (Email, E-Brochures, E-Flyers, AI Digital Marketing Engine, and AI Social Media Management), integrated administrative tools (CRM, Commission & Payout Banking, Sales & Staff Performance Reports, Stock & Inventory Management, and Product Movement tracking), plus integrated ShotoraAI omnichannel customer care across Phone, WhatsApp, and Web Chat.',
  stats: [
    { label: 'Platform & AI Uptime SLA', value: '99.5%', suffix: '' },
    { label: 'Marketer Cohort Deployment', value: '7–10', suffix: ' Days' },
    { label: 'ShotoraAI Initial Response', value: '< 5', suffix: 's' },
    { label: 'Commission Payout SLA', value: '48', suffix: ' hrs' }
  ]
};

export const subscriptionPillars: SubscriptionPillar[] = [
  {
    id: 'recruitment-screening',
    number: '01',
    title: 'Recruitment & Screening of Marketers',
    shortTitle: 'Recruitment & Screening',
    iconName: 'UserCheck',
    summary:
      'We source, shortlist, and evaluate commercially driven marketers and business development reps matched to your industry and growth goals.',
    overview:
      'Building a high-performing sales and marketing team from scratch drains executive time and recruitment budgets. Pryce manages the entire talent acquisition pipeline—sourcing, shortlisting, and evaluating commercially driven marketers and business development representatives tailored to your industry, buyer persona, and geographic territories.',
    items: [
      {
        title: 'Role- & Vertical-Specific Talent Sourcing',
        description:
          'Targeted recruitment across B2B enterprise sales, B2C consumer acquisition, retail/channel distribution, and digital demand generation.'
      },
      {
        title: 'Multi-Stage Commercial Screening',
        description:
          'Structured aptitude assessments, communication evaluations, objection-handling roleplays, and past sales track-record verification before any candidate is assigned to your brand.'
      },
      {
        title: 'Rapid Cohort Deployment & Replacement Guarantee',
        description:
          'Deploy vetted marketers within 7–10 business days, backed by a contractual replacement SLA if a marketer underperforms or exits.'
      }
    ]
  },
  {
    id: 'background-kym',
    number: '02',
    title: 'Background Check & KYM (Know Your Marketer)',
    shortTitle: 'Background Check & KYM',
    iconName: 'ShieldCheck',
    badge: 'QR Verified',
    summary:
      'Comprehensive identity, guarantor, and employment verification paired with scannable QR Digital Marketer IDs for total brand trust.',
    overview:
      'Because marketers represent your brand in the marketplace, handle customer relationships, and manage allocated inventory, trust and accountability are foundational. Every Pryce marketer passes our proprietary Know Your Marketer (KYM) verification protocol prior to deployment.',
    items: [
      {
        title: 'Identity, Address & Guarantor Verification',
        description:
          'Government-issued ID validation, physical residential address confirmation, and verified professional/personal guarantor documentation.'
      },
      {
        title: 'Employment History & Reference Screening',
        description:
          'Direct verification of prior employment records, commercial integrity, and professional references.'
      },
      {
        title: 'Scannable QR Digital Marketer ID',
        description:
          'Every deployed marketer is issued an official Pryce QR-coded Digital ID card linked to a live verification portal—allowing prospects and retail partners to confirm in seconds that the rep is actively authorized to represent your company.'
      },
      {
        title: 'Digital NDA & Anti-Poaching Governance',
        description:
          'Mandatory execution of confidentiality, brand-protection, and non-solicitation agreements during onboarding.'
      }
    ]
  },
  {
    id: 'brand-training',
    number: '03',
    title: 'Brand & Product Training for Marketers',
    shortTitle: 'Brand & Product Training',
    iconName: 'GraduationCap',
    summary:
      'Structured onboarding covering your product specifications, pricing, value proposition, objection handling, and partner CRM workflows.',
    overview:
      'Even experienced salespeople fail if they do not understand your product nuances or brand positioning. Pryce transforms vetted recruits into articulate brand ambassadors through structured, ongoing enablement.',
    items: [
      {
        title: 'Custom Product & Value Proposition Immersion',
        description:
          'Structured Learning Management System (LMS) modules and live workshops covering your product specifications, pricing tiers, competitive differentiators, and buyer objection handling.'
      },
      {
        title: 'Brand Voice & Compliance Calibration',
        description:
          'Training on approved messaging, discounting guardrails, and customer engagement standards so every prospect receives a consistent brand experience.'
      },
      {
        title: 'Hands-On Administrative & CRM Tool Certification',
        description:
          'Practical training on Pryce and partner CRM tools, mobile order capture, GPS field check-ins, and inventory logging so reps execute with full operational discipline from day one.'
      }
    ]
  },
  {
    id: 'marketing-tools',
    number: '04',
    title: 'Marketing Tools Suite (AI-Powered Content & Campaign Engine)',
    shortTitle: 'AI Marketing Tools Suite',
    iconName: 'Megaphone',
    badge: '5 Integrated Tools',
    summary:
      'Full access to our Email Marketing Engine, Brand-Locked E-Brochures, E-Flyers, AI Digital Marketing Engine, and AI-Assisted Social Media Account Management.',
    overview:
      'Every subscribed company gains immediate access to an integrated suite of digital marketing and creative execution tools—enabling continuous brand visibility and lead generation without maintaining a bloated internal marketing team.',
    items: [
      {
        code: 'A',
        title: 'Email Marketing Engine',
        description:
          'Build, schedule, and automate targeted outbound email campaigns, prospect nurture drip sequences, and newsletter broadcasts with open, click, and reply tracking.'
      },
      {
        code: 'B',
        title: 'E-Brochures',
        description:
          'Interactive, mobile-friendly digital product catalogs and company profile brochures that marketers can share instantly via WhatsApp, email, or QR scan—with brand-locked pricing to prevent unauthorized edits.'
      },
      {
        code: 'C',
        title: 'AI Digital Marketing Engine',
        description:
          'An intelligent campaign assistant that generates high-converting ad copy, recommends audience targeting parameters, builds multi-channel campaign funnels, and optimizes marketing spend against actual sales conversion ROI.'
      },
      {
        code: 'D',
        title: 'AI-Assisted Social Media Account Management',
        description:
          'Centralized management of your brand’s social media handles—featuring AI-generated content calendars, platform-tailored captions, scheduled publishing, trend alerts, and smart engagement/comment response drafts.'
      },
      {
        code: 'E',
        title: 'E-Flyers',
        description:
          'Customizable, brand-locked promotional e-flyers and announcement graphics designed for rapid sharing across WhatsApp statuses, social feeds, and direct prospect outreach.'
      }
    ]
  },
  {
    id: 'administrative-erp',
    number: '05',
    title: 'Administrative & Commercial Operations Tools (ERP)',
    shortTitle: 'Admin & ERP Tools',
    iconName: 'Database',
    badge: '6 Core Modules',
    summary:
      'Run your entire commercial operation with integrated CRM, Commission Management & Payout Banking, Sales & Staff Performance Reports, Stock & Inventory Management, and Product Movement tracking.',
    overview:
      'Pryce equips both subscribing company executives and deployed marketers with a unified operational backbone that connects customer engagement directly to stock movement, staff accountability, and financial payouts.',
    items: [
      {
        code: 'A',
        title: 'Customer Relationship Management (CRM)',
        description:
          'Centralized contact and lead database with automated lead routing, deal stage tracking, follow-up reminders, interaction history, and duplicate-lead protection.'
      },
      {
        code: 'B',
        title: 'Commission Management & Integrated Payout Banking',
        description:
          'Configurable commission rules (flat-rate, percentage, tiered accelerators, or team overrides) that automatically calculate earned incentives from verified deals and disburse base pay and commissions directly to marketers’ integrated payout bank accounts.'
      },
      {
        code: 'C',
        title: 'Sales Performance Report',
        description:
          'Real-time executive dashboards tracking lead-to-close conversion rates, revenue by product line, campaign attribution, territory revenue, and pipeline velocity.'
      },
      {
        code: 'D',
        title: 'Staff / Marketer Performance Management',
        description:
          'Individual rep KPI scorecards, daily activity logs (calls, emails, demos, GPS field visits), target-vs-actual leaderboards, and QA coaching reviews.'
      },
      {
        code: 'E',
        title: 'Stock & Inventory Management',
        description:
          'Live visibility into available product units across central warehouses, regional depots, and field marketer allocations—complete with low-stock alerts and pricing controls.'
      },
      {
        code: 'F',
        title: 'Product Movement Tracking',
        description:
          'End-to-end audit trail tracking stock dispatch from warehouse to marketer, customer deliveries, sample issuances, and returns—reconciling physical product movement directly against closed sales orders.'
      }
    ]
  },
  {
    id: 'shotora-ai-call-center',
    number: '06',
    title: 'Integrated Third-Party AI Call Center (Powered by ShotoraAI)',
    shortTitle: 'ShotoraAI Call Center',
    iconName: 'Bot',
    badge: 'Powered by ShotoraAI',
    summary:
      'Through Pryce’s native integration with ShotoraAI, each subscribed company is provisioned with dedicated AI customer care channels—Phone Number, WhatsApp Business, and Web Chat.',
    overview:
      'Marketing and sales momentum collapses when inbound customer inquiries go unanswered. Through Pryce’s strategic integration with ShotoraAI—a specialized third-party omnichannel AI call center platform—every subscribed company is provisioned with dedicated AI customer care channels seamlessly connected to Pryce’s CRM and trained specifically on your brand, products, and FAQs.',
    items: [
      {
        title: 'Dedicated Business Phone Number (AI Voice Agent)',
        description:
          'An assigned phone line powered by ShotoraAI that answers inbound calls 24/7 with natural, human-like voice interaction—handling product inquiries, booking appointments, capturing orders, and escalating complex calls to human reps.'
      },
      {
        title: 'Dedicated WhatsApp Business Channel',
        description:
          '24/7 AI-powered WhatsApp customer care capable of answering product questions, automatically sending Pryce e-brochures and e-flyers, qualifying buyer intent, and following up on pending quotes.'
      },
      {
        title: 'Website AI Chat Widget',
        description:
          'An embeddable web chat assistant that engages website visitors in real time, captures contact details, answers FAQs, and routes qualified leads directly into your Pryce CRM for immediate marketer follow-up.'
      },
      {
        title: 'Turnkey Provisioning Without Separate Contracts',
        description:
          'Pryce manages the ShotoraAI provisioning, knowledge-base ingestion, and CRM webhook integration under your single Pryce subscription—eliminating the need to negotiate or configure a separate AI vendor contract.'
      }
    ]
  }
];

export const whyPartnerItems: WhyPartnerItem[] = [
  {
    id: 'marketing-led-growth',
    number: '01',
    title: 'Marketing-Led Growth',
    description:
      'From AI-powered digital campaigns, social media management, and brand-locked e-brochures to outbound email drips, we drive qualified demand straight into your CRM.',
    iconName: 'TrendingUp'
  },
  {
    id: 'kym-verified-precision',
    number: '02',
    title: 'KYM-Verified Commercial Precision',
    description:
      'Deploy marketers vetted through identity, guarantor, and employment KYM checks—equipped with scannable QR Digital IDs and certified on your brand and CRM from day one.',
    iconName: 'Target'
  },
  {
    id: 'unified-erp-governance',
    number: '03',
    title: 'Unified ERP, Inventory & Commission Control',
    description:
      'Connect every lead, stock dispatch, product movement log, sales performance report, and automated marketer bank payout inside one transparent administrative platform.',
    iconName: 'Sliders'
  },
  {
    id: 'shotora-ai-scaling',
    number: '04',
    title: '24/7 Integrated ShotoraAI Care',
    description:
      'Never miss an inbound buyer. Your assigned Phone Number, WhatsApp Business line, and Web Chat widget answer in under 5 seconds and sync every lead directly to your marketers.',
    iconName: 'Zap'
  }
];

// Core Solutions Hierarchy per Part 2.4 of the Blueprint
export const coreSolutions: SolutionCard[] = [
  {
    id: 'integrated-sales',
    slug: '/services/integrated-sales',
    title: 'Integrated B2B & B2C Sales',
    badge: 'Top Solution',
    summary:
      'Accelerate pipeline velocity and revenue conversion with end-to-end inside and field sales teams trained in lead qualification, outbound acquisition, consultative closing, and account growth.',
    iconName: 'BarChart3',
    deliverables: [
      'End-to-End Inside & Field Sales Units',
      'Live CRM Pipeline & Deal Stage Tracking',
      'Stock, Inventory & Product Movement Sync',
      'Automated Commission & Performance Dashboards'
    ]
  },
  {
    id: 'marketing-outsourcing',
    slug: '/services/marketing-outsourcing',
    title: 'Marketing Outsourcing',
    badge: 'Core Focal Point',
    summary:
      'Outsource your full-funnel marketing execution—combining AI digital campaigns, social media account management, email marketing, e-brochures, and e-flyers with live ROI attribution.',
    iconName: 'Megaphone',
    deliverables: [
      'AI Digital Marketing Engine & Ad Optimization',
      'AI-Assisted Social Media Account Management',
      'Email Marketing Engine & Drip Sequences',
      'Brand-Locked E-Brochures & Promotional E-Flyers'
    ]
  },
  {
    id: 'sales-rep-outsourcing',
    slug: '/services/sales-rep-outsourcing',
    title: 'Business Development Agents / Sales Rep Outsourcing',
    summary:
      'Deploy dedicated, KYM-verified Business Development Representatives (BDRs) and field sales reps equipped with mobile CRM, QR Digital IDs, inventory tracking, and digital order capture.',
    iconName: 'Users',
    deliverables: [
      'Multi-Stage Screening & KYM Background Checks',
      'Scannable QR Digital Marketer ID & NDA',
      'Brand, Product & CRM Tool Certification',
      'GPS Field Check-Ins & Replacement SLA'
    ]
  },
  {
    id: 'omnichannel-cx',
    slug: '/services/omnichannel-cx',
    title: 'Omnichannel CX & Retention (Powered by ShotoraAI)',
    badge: 'ShotoraAI',
    summary:
      'Deliver instant 24/7 customer care across your assigned Phone number, WhatsApp Business line, and Web Chat widget through Pryce’s native ShotoraAI integration.',
    iconName: 'Headphones',
    deliverables: [
      'Dedicated AI Business Phone Number (Voice)',
      '24/7 WhatsApp Business AI & E-Brochure Sharing',
      'Embeddable Website AI Chat Widget',
      'Direct CRM Lead Routing (< 5s Response SLA)'
    ]
  },
  {
    id: 'commercial-consulting',
    slug: '/services/commercial-consulting',
    title: 'Commercial & CX Consulting',
    summary:
      'Audit your marketing-to-sales funnel, eliminate conversion bottlenecks, and optimize revenue operations through data-backed strategy, ERP workflows, and QA frameworks.',
    iconName: 'Compass',
    deliverables: [
      'Marketing-to-Sales Funnel Audits',
      'Sales, KYM & Rep Playbook Design',
      'CRM, Inventory & Commission ERP Optimization',
      'SLA Governance & Executive KPI Scorecards'
    ]
  }
];

export const lifecycleSteps: LifecycleStep[] = [
  {
    step: '01',
    title: 'Subscribe & Configure Your Commercial Workspace',
    description:
      'Select your Pryce subscription tier (Growth, Scale, or Enterprise). During onboarding, we configure your brand workspace—setting up your product catalog, pricing rules, stock and inventory parameters, commission formulas, and provisioning your integrated ShotoraAI channels (assigned Phone Number, WhatsApp Business line, and Web Chat widget).'
  },
  {
    step: '02',
    title: 'Recruitment, Screening & KYM Background Verification',
    description:
      'We recruit and screen commercially driven marketers and business development reps matched to your industry. Before deployment, every candidate passes Pryce’s Know Your Marketer (KYM) verification protocol—covering identity checks, guarantor validation, and employment history screening—and receives a scannable QR Digital Marketer ID.'
  },
  {
    step: '03',
    title: 'Brand, Product & Administrative Tool Certification',
    description:
      'Once cleared, marketers complete structured onboarding through Pryce’s training curriculum:',
    bullets: [
      {
        label: 'Brand & Product Mastery',
        detail: 'Reps master your product specifications, pricing tiers, value proposition, and objection-handling playbooks.'
      },
      {
        label: 'CRM, Inventory & Field Tool Proficiency',
        detail: 'We train every marketer on partner CRM tools, mobile order capture, GPS field check-ins, and Stock & Product Movement logging so every contact, visit, and inventory unit is accounted for.'
      }
    ]
  },
  {
    step: '04',
    title: 'Launch AI Marketing Tools & Integrated ShotoraAI Channels',
    description:
      'While your marketers prepare for outreach, your automated marketing and customer care engines go live:',
    bullets: [
      {
        label: 'Marketing Tools Activation',
        detail: 'Your subscription activates targeted Email campaigns, AI Digital Marketing optimization, AI-Assisted Social Media account management, and brand-locked E-Brochures and E-Flyers.'
      },
      {
        label: 'ShotoraAI 24/7 Omnichannel Desk',
        detail: 'Your assigned Phone number, WhatsApp line, and Web Chat widget—powered by ShotoraAI and natively integrated into your Pryce workspace—begin answering customer inquiries 24/7, sharing e-brochures, qualifying leads, and routing hot prospects directly into your CRM.'
      }
    ]
  },
  {
    step: '05',
    title: 'Omnichannel Sales Execution & Product Movement Tracking',
    description:
      'Your marketers engage B2B and B2C prospects across digital channels and physical territories. Every interaction, quote, and closed order updates your CRM, Stock & Inventory Management, and Product Movement modules in real time—giving leadership complete visibility from warehouse dispatch to final customer delivery.'
  },
  {
    step: '06',
    title: 'Performance Management, Automated Commissions & Bank Payouts',
    description:
      'Track revenue and team productivity through live Sales Performance Reports and Staff/Marketer Performance Management dashboards. When deals close and milestones are verified, Pryce’s Commission Management System automatically computes rep earnings and disburses salaries and commissions directly into their integrated payout bank accounts.'
  }
];

export const implementationTimeline = [
  {
    phase: '1. Discovery & System Provisioning',
    timeline: 'Days 1–2',
    milestones:
      'Kickoff workshop, brand asset ingestion, CRM, Stock/Inventory & Product Movement setup, ShotoraAI Phone/WhatsApp/Web provisioning.'
  },
  {
    phase: '2. Recruitment & KYM Vetting',
    timeline: 'Days 3–5',
    milestones:
      'Candidate screening, KYM background/guarantor checks, QR Digital ID issuance, and NDA execution.'
  },
  {
    phase: '3. Brand, Product & CRM Training',
    timeline: 'Days 6–8',
    milestones:
      'Live product training, email/e-brochure/e-flyer readiness, CRM & inventory simulation, and ShotoraAI routing tests.'
  },
  {
    phase: '4. Go-Live & Campaign Launch',
    timeline: 'Days 9–10',
    milestones:
      'AI digital & social campaigns launch, marketers deploy to territories, and live Sales & Staff Performance Reports open.'
  }
];

export const platformArchitectureTable = [
  {
    pillar: '1. Recruitment & KYM',
    tools: 'Talent sourcing, screening, KYM background checks, QR Digital IDs & NDAs',
    impact: 'Trusted, vetted marketers deployed rapidly without hiring friction'
  },
  {
    pillar: '2. Brand & Product Training',
    tools: 'Custom product curriculum, brand voice calibration & partner CRM training',
    impact: 'Accurate, persuasive customer conversations from day one'
  },
  {
    pillar: '3. Marketing Tools Suite',
    tools: 'Email engine, E-brochures, E-flyers, AI Digital Marketing Engine & AI Social Media',
    impact: 'Consistent brand visibility, compliant collateral, and inbound demand'
  },
  {
    pillar: '4. Administrative & ERP Tools',
    tools: 'CRM, Sales & Staff Performance Reports, Stock & Inventory, Product Movement',
    impact: 'Zero lost leads, tight inventory control, and full rep accountability'
  },
  {
    pillar: '5. Commission & Banking',
    tools: 'Automated Commission Management System & integrated payout bank accounts',
    impact: 'Transparent incentive tracking and on-time bank disbursements'
  },
  {
    pillar: '6. Integrated ShotoraAI Care',
    tools: 'Provisioned Phone Number, WhatsApp Business & Web Chat via ShotoraAI integration',
    impact: '24/7 instant customer support, e-brochure delivery, and CRM lead routing'
  }
];

export const slaBenchmarks = [
  {
    area: 'Platform & Integrated ShotoraAI Uptime',
    metric: 'Monthly system & channel availability',
    benchmark: '99.5% monthly uptime',
    remedy: 'Prorated service credit on monthly base fee if uptime falls below 99.0%'
  },
  {
    area: 'ShotoraAI Initial Response',
    metric: 'Automated response latency (Web & WhatsApp)',
    benchmark: 'Less than 5 seconds',
    remedy: 'Immediate technical escalation and routing failover'
  },
  {
    area: 'Marketer Deployment',
    metric: 'Onboarding & deployment of initial cohort',
    benchmark: '7–10 business days',
    remedy: 'Delayed seat billing starts only upon deployment'
  },
  {
    area: 'Marketer Replacement',
    metric: 'Replacement of underperforming/attrited rep',
    benchmark: '7–14 business days (tier)',
    remedy: 'Seat fee paused during vacancy exceeding SLA window'
  },
  {
    area: 'Commission Disbursement',
    metric: 'Payout to marketer bank accounts after sign-off',
    benchmark: 'Within 48 business hours',
    remedy: 'Priority reconciliation and treasury escalation'
  },
  {
    area: 'Support Response Time',
    metric: 'Critical Platform or ShotoraAI integration ticket',
    benchmark: 'Within 2 business hours',
    remedy: 'Dedicated engineering assignment until resolution'
  }
];

export const pricingTiers: PricingTier[] = [
  {
    id: 'growth',
    name: 'Pryce Growth',
    teamSize: '1 to 5 Vetted Marketers',
    tagline:
      'Launch structured B2B & B2C outreach without building an internal department. Ideal for SMEs, startups, and regional businesses.',
    monthlyLabel: 'Base Platform + Per-Seat Fee',
    annualNote: 'Save up to 15% on Platform Base Fees with annual billing',
    ctaLabel: 'Start with Pryce Growth',
    highlights: [
      {
        category: 'Recruitment, KYM & Training',
        detail:
          'Marketer recruitment & screening, identity/guarantor/reference KYM checks, Digital Marketer ID, self-paced product LMS + 1 live onboarding workshop, and core CRM training.'
      },
      {
        category: 'Marketing Tools Suite',
        detail:
          'Email engine (up to 10,000 emails/mo), customizable E-Brochure & E-Flyer templates, basic AI Digital Marketing ad-copy generator, and AI-Assisted Social Media management across 2 channels.'
      },
      {
        category: 'Administrative Tools',
        detail:
          'Full CRM, flat/percentage Commission Management, monthly bank rail payouts, Sales Performance Reports, Staff Performance tracking, and basic Stock/Product catalog.'
      },
      {
        category: 'Integrated ShotoraAI & SLA',
        detail:
          'Provisioned ShotoraAI Web Chat Widget (up to 1,000 sessions/mo), Shared Customer Success Desk, and standard marketer replacement within 14 business days.'
      }
    ]
  },
  {
    id: 'scale',
    name: 'Pryce Scale',
    badge: 'Most Popular',
    popular: true,
    teamSize: '6 to 25 Vetted Marketers',
    tagline:
      'Full-funnel AI marketing, live inventory & product movement tracking, and omnichannel ShotoraAI voice & WhatsApp support.',
    monthlyLabel: 'Base Platform + Per-Seat Fee',
    annualNote: 'Save up to 15% on Platform Base Fees with annual billing',
    ctaLabel: 'Start with Pryce Scale',
    highlights: [
      {
        category: 'Enhanced KYM & Enablement',
        detail:
          'Full KYM employment & address dossier, branded QR ID with live verification portal, custom product curriculum, bi-weekly coaching, and full CRM & inventory tool certification.'
      },
      {
        category: 'AI Marketing & Content Engine',
        detail:
          'Email engine (up to 50,000 automated drip emails/mo), brand-locked E-Brochures & E-Flyers, full AI Digital Marketing Engine, and AI-Assisted Social Media management across 5 channels.'
      },
      {
        category: 'Full Administrative & Inventory Suite',
        detail:
          'Advanced CRM, tiered Commission Management with automated bank wallet payouts, real-time Sales & Staff Performance Reports, live Stock & Inventory Management, Product Movement tracking, and GPS field check-ins.'
      },
      {
        category: 'Integrated ShotoraAI & SLA',
        detail:
          'Assigned Business Phone Number + WhatsApp Business API + Web Chat via ShotoraAI (2,500 AI voice mins + 5,000 WhatsApp/web chats/mo), Dedicated Account Manager, and priority replacement within 7 business days.'
      }
    ]
  },
  {
    id: 'enterprise',
    name: 'Pryce Enterprise',
    teamSize: '25+ Vetted Marketers',
    tagline:
      'High-volume omnichannel automation, multi-warehouse stock governance, and custom banking integrations.',
    monthlyLabel: 'Custom Enterprise Architecture',
    annualNote: 'Multi-region volume pricing & custom annual contracts',
    ctaLabel: 'Request Enterprise Proposal',
    highlights: [
      {
        category: 'Enterprise KYM & Academy',
        detail:
          'Multi-region cohort headhunting, criminal/credit screening, continuous compliance monitoring, and a dedicated Pryce Academy training track.'
      },
      {
        category: 'Unlimited Marketing Orchestration',
        detail:
          'Unlimited email sending with dedicated IP, custom interactive E-Brochures & E-Flyers, predictive multi-market AI Digital Marketing Engine, and AI Social Media listening across unlimited handles.'
      },
      {
        category: 'Enterprise ERP & Treasury Rails',
        detail:
          'Custom CRM/ERP sync, multi-tier Commission overrides with split-settlement & virtual collection accounts, executive BI Sales & Staff Performance suite, and multi-warehouse Stock, Inventory & Product Movement controls.'
      },
      {
        category: 'Enterprise ShotoraAI & SLA',
        detail:
          'Multiple regional Phone numbers, multi-brand WhatsApp lines, Web Chat via ShotoraAI, custom voice personas, multilingual support, supervisor whisper/barge QA, and 72-hour priority bench replacement.'
      }
    ]
  }
];

export const featureMatrixGroups: FeatureMatrixGroup[] = [
  {
    groupTitle: 'Pillar 1 & 2: Recruitment, Screening & KYM',
    rows: [
      {
        feature: 'Recommended Team Size',
        growth: '1 – 5 Vetted Marketers',
        scale: '6 – 25 Vetted Marketers',
        enterprise: '25+ Vetted Marketers (Multi-region)'
      },
      {
        feature: 'Recruitment & Screening',
        growth: 'Standard commercial pool matching',
        scale: 'Role- & industry-specific sourcing',
        enterprise: 'Dedicated headhunting & regional cohorts'
      },
      {
        feature: 'KYM & Background Checks',
        growth: 'Identity, guarantor & reference checks',
        scale: 'Full KYM dossier, employment & address check',
        enterprise: 'Enhanced KYM, criminal/credit & continuous audit'
      },
      {
        feature: 'Digital QR Marketer ID',
        growth: 'Standard Digital ID card',
        scale: 'Branded QR ID + live public verification portal',
        enterprise: 'Co-branded Digital ID + geo-tagged badge logs'
      }
    ]
  },
  {
    groupTitle: 'Pillar 3: Brand & Product Training',
    rows: [
      {
        feature: 'Brand & Product Curriculum',
        growth: 'Self-paced LMS + 1 live onboarding session',
        scale: 'Custom product curriculum + bi-weekly coaching',
        enterprise: 'Dedicated Pryce Academy track + launch certs'
      },
      {
        feature: 'CRM & Admin Tool Training',
        growth: 'Core CRM navigation & lead logging',
        scale: 'Full CRM, order capture & inventory training',
        enterprise: 'Custom SOP certification + train-the-trainer'
      }
    ]
  },
  {
    groupTitle: 'Pillar 4: Marketing Tools Suite',
    rows: [
      {
        feature: 'A. Email Marketing Engine',
        growth: 'Up to 10,000 emails/mo + templates',
        scale: 'Up to 50,000 emails/mo + drip & A/B testing',
        enterprise: 'Unlimited sending + dedicated IP + triggers'
      },
      {
        feature: 'B. E-Brochures',
        growth: 'Standard customizable e-brochure templates',
        scale: 'Custom-branded e-brochures & dynamic price lists',
        enterprise: 'Interactive digital catalogs + custom studio'
      },
      {
        feature: 'C. AI Digital Marketing Engine',
        growth: 'Basic campaign copy & ad-headline generator',
        scale: 'Full multi-channel campaign builder & ROI optimizer',
        enterprise: 'Predictive budget allocation & multi-market engine'
      },
      {
        feature: 'D. AI Social Media Management',
        growth: '2 channels • Scheduled posts & AI captions',
        scale: '5 channels • AI calendar, trends & reply drafts',
        enterprise: 'Unlimited handles • AI social listening & sentiment'
      },
      {
        feature: 'E. E-Flyers',
        growth: 'Standard promotional e-flyer templates',
        scale: 'Brand-locked e-flyers & QR campaign flyers',
        enterprise: 'Motion e-flyers + multi-level approval workflows'
      }
    ]
  },
  {
    groupTitle: 'Pillar 5: Administrative & ERP Tools',
    rows: [
      {
        feature: 'A. CRM & Contact Management',
        growth: 'Full contact database, deal stages & logs',
        scale: 'Automated lead scoring, routing & deduping',
        enterprise: 'Custom objects, multi-pipeline & ERP/API sync'
      },
      {
        feature: 'B. Commission Management & Banking',
        growth: 'Flat/percentage rules + monthly batch payout',
        scale: 'Tiered accelerators + automated bank wallet payouts',
        enterprise: 'Multi-tier overrides, split-settlement & virtual accts'
      },
      {
        feature: 'C. Sales Performance Report',
        growth: 'Weekly sales & pipeline summary reports',
        scale: 'Real-time revenue, conversion & territory reports',
        enterprise: 'Executive BI suite, CAC/LTV & scheduled exports'
      },
      {
        feature: 'D. Staff / Marketer Performance Mgmt',
        growth: 'Activity logs & basic target tracking',
        scale: 'Real-time KPI scorecards, GPS check-ins & leaderboards',
        enterprise: '360-degree QA scorecards, route heatmaps & imprest'
      },
      {
        feature: 'E. Stock & Inventory Management',
        growth: 'Basic product catalog & price list view',
        scale: 'Live warehouse/van stock levels & low-stock alerts',
        enterprise: 'Multi-warehouse FIFO/expiry & stock reconciliation'
      },
      {
        feature: 'F. Product Movement Tracking',
        growth: 'Manual order-to-stock notes',
        scale: 'Batch dispatch, van transfer & delivery tracking',
        enterprise: 'Full end-to-end audit trail, samples & returns'
      }
    ]
  },
  {
    groupTitle: 'Pillar 6: Integrated ShotoraAI Call Center',
    rows: [
      {
        feature: 'Assigned Customer Care Channels',
        growth: 'ShotoraAI Web Chat Widget',
        scale: 'Assigned Phone Number + WhatsApp API + Web Chat',
        enterprise: 'Multiple Regional Numbers + Multi-Brand WhatsApp'
      },
      {
        feature: 'Monthly AI Capacity',
        growth: 'Up to 1,000 web chat sessions/mo',
        scale: '2,500 AI voice mins + 5,000 WhatsApp/web chats/mo',
        enterprise: 'High-volume custom pools + concurrent call scaling'
      },
      {
        feature: 'AI Capabilities & CRM Sync',
        growth: '24/7 FAQ handling & lead capture',
        scale: '24/7 qualification, e-brochure sending & CRM routing',
        enterprise: 'Custom voice personas, multilingual & supervisor QA'
      }
    ]
  },
  {
    groupTitle: 'Support & SLAs',
    rows: [
      {
        feature: 'Account Management & SLA',
        growth: 'Shared CS Desk • 14-day rep replacement',
        scale: 'Dedicated Account Mgr • 7-day rep replacement',
        enterprise: 'Commercial Director + Architect • 72-hr bench'
      }
    ]
  }
];

export const modularAddOns = [
  'On-Demand Marketer Seats (prorated)',
  'ShotoraAI Voice & WhatsApp Top-Up Packs',
  'Virtual Collection Account & Split-Settlement Module',
  'Physical Field Activation & POSM Kits',
  'Custom Motion & Video Creative Pack'
];

export const pricingFaqs = [
  {
    q: 'How does Pryce’s Hybrid Pricing Model work?',
    a: 'Every subscription combines two transparent components: (1) a Monthly Platform & AI Base Fee covering your Marketing Tools Suite, Administrative/ERP modules, and integrated ShotoraAI channel allocations, and (2) a Per-Marketer Seat Fee covering recruitment, KYM background verification, QR Digital ID, brand & CRM training, supervision, and bank payout administration.'
  },
  {
    q: 'What is the minimum subscription commitment?',
    a: 'Growth and Scale plans typically carry a 3-month initial term to cover upfront recruitment, KYM background checks, and product/CRM training, transitioning to flexible monthly or annual renewals afterward. Annual billing saves up to 15% on Platform Base Fees.'
  },
  {
    q: 'How are marketer commissions and salaries funded and paid?',
    a: 'Monthly Per-Marketer Seat Fees cover recruitment, vetting, training, and administration. Variable sales commissions are funded into your approved Pryce commission pool based on verified Sales Performance Reports and disbursed directly to marketers’ integrated bank accounts within 48 business hours of sign-off.'
  },
  {
    q: 'Do we need a separate account or contract with ShotoraAI?',
    a: 'No. ShotoraAI is a third-party AI call center platform integrated directly into Pryce. Pryce provisions your dedicated Phone number, WhatsApp Business channel, and Web Chat widget, configures your brand knowledge base, and includes baseline usage directly within your Pryce subscription.'
  }
];

export const marketingOutsourcingDetail = {
  title: 'Marketing Outsourcing',
  badge: 'Core Focal Point',
  headline: 'AI-Powered Full-Funnel Marketing Execution Under One Subscription',
  overview:
    'Building an in-house multi-disciplinary marketing department is costly and slow. Pryce gives your business immediate access to our complete AI Marketing Tools Suite—combining Email Marketing, Brand-Locked E-Brochures, E-Flyers, our AI Digital Marketing Engine, and AI-Assisted Social Media Account Management with live CRM ROI attribution.',
  whatWeDeliver: [
    {
      title: 'A. Email Marketing Engine',
      description:
        'Build, schedule, and automate targeted outbound email campaigns, prospect nurture drip sequences, and newsletter broadcasts with full open, click, and reply tracking.'
    },
    {
      title: 'B. Brand-Locked E-Brochures & E. E-Flyers',
      description:
        'Interactive, mobile-friendly digital product catalogs and promotional e-flyers marketers share instantly via WhatsApp, email, or QR scan—with locked pricing to prevent unauthorized edits.'
    },
    {
      title: 'C. AI Digital Marketing Engine',
      description:
        'Intelligent campaign assistant generating high-converting ad copy, recommending audience targeting, building multi-channel funnels, and optimizing ad spend against verified CRM sales.'
    },
    {
      title: 'D. AI-Assisted Social Media Account Management',
      description:
        'Centralized management of your social handles featuring AI-generated content calendars, platform-tailored captions, scheduled publishing, trend alerts, and smart engagement drafts.'
    }
  ]
};

export const salesRepOutsourcingDetail = {
  title: 'Business Development Agents / Sales Rep Outsourcing',
  headline: 'KYM-Vetted, Brand-Trained Marketers & BDRs Equipped for Market Execution',
  overview:
    'Expanding into new territories or scaling outbound sales requires trusted, well-trained talent. Pryce recruits, screens, KYM-verifies, trains, and manages dedicated Business Development Representatives and field marketers who represent your brand exclusively with QR Digital IDs and live CRM/inventory tools.',
  coreCapabilities: [
    {
      title: 'Multi-Stage Recruitment & Commercial Screening',
      description:
        'Role- and vertical-specific sourcing across B2B, B2C, and retail channels—vetted via aptitude assessments, objection-handling roleplays, and track-record verification.'
    },
    {
      title: 'KYM Background Verification & Scannable QR Digital ID',
      description:
        'Government ID, physical address, guarantor, and employment history verification paired with a scannable QR Digital Marketer ID and mandatory digital NDA.'
    },
    {
      title: 'Brand, Product & CRM/Inventory Certification',
      description:
        'Structured LMS immersion on your product specs, pricing guardrails, mobile order capture, GPS field check-ins, and Stock & Product Movement logging.'
    }
  ],
  keyOutcomes: [
    'Rapid cohort deployment within 7–10 business days without fixed payroll overhead.',
    'Contractual marketer replacement guarantee (7–14 business days, or 72-hr enterprise bench).',
    'Automated Commission Management & direct bank payouts tied to verified Sales Performance Reports.'
  ]
};

export const omnichannelCxDetail = {
  title: 'Omnichannel CX & Retention (Powered by ShotoraAI)',
  headline: '24/7 Integrated ShotoraAI Call Center Across Phone, WhatsApp & Web Chat',
  overview:
    'Marketing and sales momentum collapses when inbound customer inquiries go unanswered. Through Pryce’s native integration with ShotoraAI, every subscribed company receives dedicated AI customer care channels trained on your brand and synced directly into your Pryce CRM—with no separate AI vendor contract required.',
  whatWeDeliver: [
    {
      title: 'Dedicated Business Phone Number (AI Voice Agent)',
      description:
        'An assigned phone line powered by ShotoraAI that answers inbound calls 24/7 with natural, human-like voice interaction—handling inquiries, booking appointments, capturing orders, and escalating complex calls to human reps.'
    },
    {
      title: 'Dedicated WhatsApp Business Channel',
      description:
        '24/7 AI-powered WhatsApp customer care that answers product questions, automatically sends Pryce e-brochures and e-flyers, qualifies buyer intent, and follows up on pending quotes.'
    },
    {
      title: 'Embeddable Website AI Chat Widget',
      description:
        'Real-time web chat assistant that engages site visitors in under 5 seconds, captures contact details, answers FAQs, and routes qualified leads straight into your Pryce CRM.'
    },
    {
      title: 'Turnkey Provisioning & Knowledge-Base Governance',
      description:
        'Pryce manages ShotoraAI channel provisioning, product knowledge-base ingestion, and CRM webhook synchronization under one unified subscription and 99.5% uptime SLA.'
    }
  ]
};

export const consultingDetail = {
  title: 'Commercial & CX Consulting',
  headline: 'Data-Driven Strategy to Align Talent, AI Marketing, Inventory & CX',
  overview:
    'Sustainable commercial scale requires tight alignment between how you attract, convert, fulfill, and retain customers. Pryce partners with leadership teams to audit funnels, configure commercial ERP governance, and deploy measurable SLA frameworks.',
  advisoryScope: [
    {
      title: 'Marketing-to-Sales Funnel & Attribution Audits',
      description:
        'Diagnose lead leakage, response delays, and messaging gaps across paid media, email, WhatsApp, voice, and field outreach.'
    },
    {
      title: 'Sales, KYM & Commission Playbook Design',
      description:
        'Design custom outreach cadences, qualification frameworks, tiered commission accelerators, and KPI/SLA scorecards.'
    },
    {
      title: 'CRM, Stock & Product Movement Optimization',
      description:
        'Configure lead routing, warehouse-to-marketer inventory reconciliation, GPS check-in workflows, and executive BI dashboards.'
    }
  ]
};

export const blogArticles = [
  {
    id: 1,
    title: 'Why Know Your Marketer (KYM) & QR Digital IDs Are Essential for Brand Protection',
    category: 'KYM & Governance',
    readTime: '4 min read',
    snippet:
      'Discover how verified identity, guarantor checks, and live scannable QR Marketer IDs eliminate impersonation risk and build instant buyer trust in the field.',
    date: 'Nov 2026'
  },
  {
    id: 2,
    title: 'Connecting Stock, Inventory & Product Movement Directly to Field Sales Commissions',
    category: 'Commercial ERP',
    readTime: '5 min read',
    snippet:
      'Learn how reconciling warehouse dispatch, van transfers, and verified deliveries inside one CRM prevents revenue leakage and automates accurate bank payouts.',
    date: 'Nov 2026'
  },
  {
    id: 3,
    title: 'Never Miss a Lead: How Integrated ShotoraAI Unifies Phone, WhatsApp & Web Chat 24/7',
    category: 'ShotoraAI & CX',
    readTime: '5 min read',
    snippet:
      'See how sub-5-second AI voice and WhatsApp responses automatically share e-brochures, qualify buyers, and hand warm leads straight to human closers.',
    date: 'Oct 2026'
  }
];
