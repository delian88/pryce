import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const DOCS: Record<string, { title: string; version: string; sections: Array<{ heading: string; body: string }> }> = {
  privacy: {
    title: 'Privacy Policy (NDPA 2023 Compliant)',
    version: 'Version 2026-v1 · Effective Dec 2026',
    sections: [
      {
        heading: '1. Data Controller & Lawful Basis',
        body: 'Pryce Intercontinental Services Ltd ("Pryce") acts as Data Controller for business subscriber accounts and as Data Processor for client customer lists processed under the Nigeria Data Protection Act (NDPA) 2023. Every marketing record carries a documented lawful basis and global opt-out enforcement.'
      },
      {
        heading: '2. Data Residency & Security',
        body: 'Personal data of Nigerian consumers is stored in-region where providers allow, encrypted in transit (TLS 1.2+) and at rest. Partner credentials and OAuth tokens are stored strictly in a server-side secrets vault and never exposed to browsers.'
      },
      {
        heading: '3. Data Subject Rights & Retention',
        body: 'Data subjects may request access, correction, opt-out, or deletion within 30 days by emailing privacy@gopryce.com. Invoices and immutable financial audit logs are retained for 6 years as required by Nigerian commercial and tax law.'
      }
    ]
  },
  terms: {
    title: 'Terms of Service',
    version: 'Version 2026-v1 · Effective Dec 2026',
    sections: [
      {
        heading: '1. Subscriptions, Minimum Terms & VAT',
        body: 'Pryce Digital bundles (Spark, Boost, Surge, Command) and Mother Subscriptions (Growth, Scale, Enterprise) are billed in Nigerian Naira (NGN) with 7.5% VAT calculated per invoice line and rounded half-up to the kobo. Boost and higher tiers carry a 3-month minimum commitment, with 5% quarterly and 15% annual discounts.'
      },
      {
        heading: '2. Prepaid Ad Wallet & Paid Media',
        body: 'Paid media spend is funded strictly from your Prepaid Ad Wallet, passed through at cost, and never exceeds your funded balance. A 15% management fee applies above your bundle ad spend cap. Business KYB (CAC) verification is required before paid media goes live.'
      },
      {
        heading: '3. Advertising Compliance (ARCON & NAFDAC)',
        body: 'Restricted categories—including loans, betting, health claims, food & drugs, and alcohol—require pre-launch review by Pryce Compliance and valid ARCON / NAFDAC vetting references where applicable.'
      }
    ]
  },
  refunds: {
    title: 'Refund & Cancellation Policy (BIL-8 to BIL-12)',
    version: 'Version 2026-v1 · Effective Dec 2026',
    sections: [
      {
        heading: '1. Subscription Cancellation (BIL-8)',
        body: 'Clients may cancel anytime; the subscription runs to the end of the paid period. Inside the 3-month minimum on Boost+, remaining minimum months are due. At period end, campaigns stop, ShotoraAI agents and numbers are released after a 30-day grace period, and workspace data remains exportable for 30 days.'
      },
      {
        heading: '2. Prepaid Ad Wallet Refunds (BIL-9)',
        body: 'Unspent Prepaid Ad Wallet balances (minus active open campaign holds) are refunded to the verified source bank account within 10 working days on request or account closure.'
      },
      {
        heading: '3. Phase 2 Outdoor & Broadcast Deposits (BIL-10)',
        body: 'Phase 2 bookings receive a full refund if Pryce or the media owner cannot run the booking. Client-initiated cancellations follow the media owner terms displayed on the quote prior to deposit payment.'
      },
      {
        heading: '4. Loyalty Token Credit & Chargebacks (BIL-11, BIL-12)',
        body: 'Unissued prepaid loyalty token credit is refundable upon programme closure; already issued customer tokens remain redeemable until expiry. On any chargeback, the matching service pauses, the ledger records the reversal, and finance reviews within 5 working days.'
      }
    ]
  },
  dpa: {
    title: 'Data Processing Agreement (NDPA 2023)',
    version: 'Version 2026-v1 · Effective Dec 2026',
    sections: [
      {
        heading: '1. Scope & Sub-Processors',
        body: 'This DPA governs Pryce\'s processing of client customer records across Pryce CRM, ShotoraAI, IgniteERP, Uverus Banking, and approved messaging sub-processors (Termii, Postmark). Raw contact lists from Pryce Reach are never exported or sold.'
      },
      {
        heading: '2. Workspace Isolation & Opt-Out Propagation',
        body: 'Every record carries a workspace ID enforced at the server data layer. Any opt-out received on SMS, email, voice, or WhatsApp blocks the contact across connectors within 5 minutes.'
      }
    ]
  }
};

export const LegalPage: React.FC = () => {
  const { doc = 'privacy' } = useParams<{ doc?: string }>();
  const current = DOCS[doc] || DOCS.privacy;

  useEffect(() => {
    document.title = `${current.title} | Pryce`;
  }, [current.title]);

  return (
    <div className="pt-28 pb-20 bg-[#fafcff] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap gap-2">
          {[
            { slug: 'privacy', label: 'Privacy Policy' },
            { slug: 'terms', label: 'Terms of Service' },
            { slug: 'refunds', label: 'Refund Policy' },
            { slug: 'dpa', label: 'Data Processing Agreement (NDPA)' }
          ].map((item) => (
            <Link
              key={item.slug}
              to={`/legal/${item.slug}`}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                doc === item.slug ? 'bg-[#2563eb] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563eb] uppercase mb-2">
              <ShieldCheck className="w-4 h-4" /> Legal &amp; NDPA Compliance
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-pryce-navy">{current.title}</h1>
            <p className="text-xs text-slate-400 mt-1">{current.version}</p>
          </div>

          <div className="space-y-6">
            {current.sections.map((s) => (
              <div key={s.heading} className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{s.heading}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
