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

export const siteMetadata = {
  name: 'Pryce Intercontinental Services Ltd',
  shortName: 'Pryce',
  tagline: 'Agile Outsourcing & Customer Experience Partner',
  description: 'Pryce Intercontinental Services Ltd (Pryce) is an agile outsourcing and customer experience partner built for modern enterprises. We help ambitious organizations streamline operations, reduce overhead, and accelerate revenue through dedicated multilingual teams and data-driven workflows.',
  phone: '+1 (800) 582-7923',
  email: 'info@pryceintercontinental.com',
  address: 'Intercontinental Business Gateway, Prime Tower Suite 400',
  year: new Date().getFullYear()
};

export const aboutContent = {
  badge: 'About Us',
  title: 'Your Agile Commercial & Customer Experience Growth Partner',
  lead: 'Pryce Intercontinental Services Ltd (Pryce) is an agile outsourcing and customer experience partner built for modern enterprises.',
  body: 'We help ambitious organizations streamline operations, reduce overhead, and accelerate revenue through dedicated multilingual teams and data-driven workflows. Acting as a seamless extension of your internal structure, Pryce transforms customer touchpoints and sales pipelines into measurable competitive advantages.',
  stats: [
    { label: 'Client Retention Rate', value: '98.5%', suffix: '+' },
    { label: 'Average Pipeline Velocity', value: '3.4x', suffix: '' },
    { label: 'Multilingual Languages Supported', value: '28', suffix: '+' },
    { label: 'SLA Response Compliance', value: '99.8%', suffix: '' }
  ]
};

export const whyPartnerItems: WhyPartnerItem[] = [
  {
    id: 'marketing-led-growth',
    number: '01',
    title: 'Marketing-Led Growth',
    description: 'From demand generation and brand positioning to digital campaign execution, we drive qualified attention straight into your revenue funnel.',
    iconName: 'TrendingUp'
  },
  {
    id: 'commercial-precision',
    number: '02',
    title: 'Commercial Precision',
    description: 'Gain immediate access to trained sales and marketing specialists aligned with your revenue targets, conversion KPIs, and brand standards from day one.',
    iconName: 'Target'
  },
  {
    id: 'tailored-gtm',
    number: '03',
    title: 'Tailored Go-To-Market Execution',
    description: 'No generic playbooks. We build custom outreach sequences, marketing funnels, and sales scripts calibrated to your exact market and buyer persona.',
    iconName: 'Sliders'
  },
  {
    id: 'agile-commercial-scaling',
    number: '04',
    title: 'Agile Commercial Scaling',
    description: 'Deploy or expand dedicated marketing squads and sales reps rapidly for product launches, new territory entries, and seasonal campaigns without fixed payroll overhead.',
    iconName: 'Zap'
  }
];

export const coreSolutions: SolutionCard[] = [
  {
    id: 'marketing-outsourcing',
    slug: '/services/marketing-outsourcing',
    title: 'Marketing Outsourcing',
    badge: 'Flagship Offering',
    summary: 'Outsource your full-funnel marketing operations—from digital campaigns, content, and brand activation to lead generation and performance analytics—for consistent market visibility.',
    iconName: 'Megaphone',
    deliverables: [
      'Demand & Lead Generation',
      'Brand & Content Marketing',
      'Go-To-Market & Product Launch Execution',
      'Performance Tracking & Attribution'
    ]
  },
  {
    id: 'sales-rep-outsourcing',
    slug: '/services/sales-rep-outsourcing',
    title: 'Business Development Agents / Sales Rep Outsourcing',
    summary: 'Deploy dedicated, brand-trained Business Development Representatives (BDRs) and field or remote sales reps to prospect new territories, book high-intent meetings, and expand market share.',
    iconName: 'Users',
    deliverables: [
      'Outbound Prospecting & Territory Penetration',
      'Lead Qualification & Appointment Setting',
      'Dedicated Brand Ambassadors',
      'Predictable Weekly Qualified Meetings'
    ]
  },
  {
    id: 'integrated-sales',
    slug: '/services/integrated-sales',
    title: 'Integrated B2B & B2C Sales',
    summary: 'Accelerate pipeline velocity and revenue conversion with end-to-end inside sales teams trained in lead qualification, outbound acquisition, consultative closing, and account growth.',
    iconName: 'BarChart3',
    deliverables: [
      'End-to-End Inside Sales Units',
      'Consultative Closing Frameworks',
      'High-Velocity Pipeline Nurturing',
      'Account Expansion & Cross-Selling'
    ]
  },
  {
    id: 'omnichannel-cx',
    slug: '/services/omnichannel-cx',
    title: 'Omnichannel CX & Retention',
    summary: 'Deliver unified, personalized customer engagement across digital, voice, and messaging channels to maximize customer lifetime value and brand loyalty.',
    iconName: 'Headphones',
    deliverables: [
      'Unified Channel Engagement (Voice, Chat, Email, WhatsApp)',
      'Onboarding & Retention Workflows',
      'Proactive Churn Reduction',
      '24/7 Multilingual SLA Response'
    ]
  },
  {
    id: 'commercial-consulting',
    slug: '/services/commercial-consulting',
    title: 'Commercial & CX Consulting',
    summary: 'Audit your marketing-to-sales funnel, eliminate conversion bottlenecks, and optimize revenue operations through data-backed strategy and QA frameworks.',
    iconName: 'Compass',
    deliverables: [
      'Marketing-to-Sales Funnel Audits',
      'Sales & Rep Playbook Design',
      'CRM & Workflow Optimization',
      'Governance & KPI Scorecards'
    ]
  }
];

export const marketingOutsourcingDetail = {
  title: 'Marketing Outsourcing',
  badge: 'Flagship Offering',
  headline: 'End-to-End Marketing Execution That Drives Qualified Demand',
  overview: 'Building an in-house multi-disciplinary marketing department is costly and slow. Pryce gives you immediate access to a complete, agile marketing engine—planning, launching, and optimizing multi-channel campaigns that build brand authority and feed your sales pipeline.',
  whatWeDeliver: [
    {
      title: 'Demand & Lead Generation',
      description: 'Targeted paid media, outbound email marketing, social selling, and conversion-focused landing funnels designed to capture high-intent prospects.'
    },
    {
      title: 'Brand & Content Marketing',
      description: 'Copywriting, campaign creative, social media management, and market positioning tailored to resonate across local and international audiences.'
    },
    {
      title: 'Go-To-Market & Product Launch Execution',
      description: 'Coordinated multi-channel rollout campaigns for new products, services, and regional market expansions.'
    },
    {
      title: 'Performance Tracking & Attribution',
      description: 'Transparent ROI reporting, campaign optimization, and tight alignment between marketing spend and closed sales revenue.'
    }
  ]
};

export const salesRepOutsourcingDetail = {
  title: 'Business Development Agents / Sales Rep Outsourcing',
  headline: 'Dedicated Business Development Reps That Open Doors and Close Markets',
  overview: 'Expanding into new territories or scaling outbound prospecting requires relentless focus and trained talent. Pryce recruits, trains, and manages dedicated Business Development Agents and Sales Representatives who represent your brand exclusively and keep your pipeline full.',
  coreCapabilities: [
    {
      title: 'Outbound Prospecting & Territory Penetration',
      description: 'Proactive market outreach across phone, email, LinkedIn, and field channels to uncover new commercial opportunities.'
    },
    {
      title: 'Lead Qualification & Appointment Setting',
      description: 'Rigorous prospect vetting to ensure your senior closers spend their time exclusively with qualified decision-makers.'
    },
    {
      title: 'Dedicated Brand Ambassadors',
      description: 'Reps deeply trained in your value proposition, pricing structure, and industry nuances—operating seamlessly inside your CRM and communication tools.'
    }
  ],
  keyOutcomes: [
    'Faster market entry without recruitment delays or fixed employment overhead.',
    'Predictable weekly volume of qualified sales meetings and active opportunities.',
    'Real-time activity tracking, call reviews, and KPI accountability.'
  ]
};

export const omnichannelCxDetail = {
  title: 'Omnichannel CX & Retention',
  headline: 'Seamless Customer Engagement That Protects and Grows Revenue',
  overview: 'Acquiring customers is only half the equation—keeping them drives sustainable profitability. Pryce unifies post-sale engagement across every touchpoint so customers experience consistent, high-trust support throughout their lifecycle.',
  whatWeDeliver: [
    {
      title: 'Unified Channel Engagement',
      description: 'Coordinated responsiveness across live chat, email, WhatsApp Business, social media, and voice.'
    },
    {
      title: 'Onboarding & Retention Workflows',
      description: 'Proactive check-ins and fast issue resolution designed to reduce churn and turn buyers into repeat advocates.'
    }
  ]
};

export const consultingDetail = {
  title: 'Commercial & CX Consulting',
  headline: 'Data-Driven Strategy to Align Marketing, Sales, and Customer Experience',
  overview: 'Sustainable growth requires tight alignment between how you attract, convert, and retain customers. Pryce partners with leadership teams to diagnose funnel drop-offs, refine go-to-market playbooks, and implement measurable performance governance.',
  advisoryScope: [
    {
      title: 'Marketing-to-Sales Funnel Audits',
      description: 'Identify lead leakage, response delays, and messaging gaps across the buyer journey.'
    },
    {
      title: 'Sales & Rep Playbook Design',
      description: 'Custom outreach cadences, qualification frameworks, and KPI/SLA scorecards.'
    },
    {
      title: 'CRM & Workflow Optimization',
      description: 'Streamline lead routing, automation triggers, and reporting dashboards.'
    }
  ]
};

export const blogArticles = [
  {
    id: 1,
    title: 'How Outsourcing Customer Service Can Boost Your Brand Loyalty and Customer Retention',
    category: 'Customer Experience',
    readTime: '4 min read',
    snippet: 'Learn how responsive, multilingual support squads turn everyday customer service inquiries into lasting customer advocacy and lifetime brand value.',
    date: 'Nov 2026'
  },
  {
    id: 2,
    title: 'How to Choose the Right Outsourcing Partner: 7 Crucial Factors to Consider',
    category: 'Outsourcing Strategy',
    readTime: '6 min read',
    snippet: 'From SLA transparency and cultural alignment to scalable sales cadences, evaluate how to select an outsourcing partner that acts as a natural extension of your team.',
    date: 'Nov 2026'
  },
  {
    id: 3,
    title: 'The Shift to Marketing-Led Growth: Scaling Pipeline Without Bloated Fixed Payroll',
    category: 'Revenue Operations',
    readTime: '5 min read',
    snippet: 'Discover why modern enterprises are swapping expensive in-house recruiting cycles for agile marketing and BDR squads to enter new territories rapidly.',
    date: 'Oct 2026'
  }
];
