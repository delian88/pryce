import React, { useEffect } from 'react';
import { ContactSection } from '../components/ContactSection';
import { HelpCircle, ChevronDown, ShieldCheck, Mail, Phone, MapPin } from 'lucide-react';
import { siteMetadata } from '../data/content';

export const ContactPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Contact & Global Operations | Pryce Intercontinental Services Ltd";
  }, []);

  const faqs = [
    {
      q: 'How fast can Pryce recruit, KYM-verify, and deploy a marketer cohort?',
      a: 'Our standard implementation timeline is 7 to 10 business days: Days 1–2 workspace & ShotoraAI provisioning, Days 3–5 recruitment & KYM background/guarantor checks with QR Digital IDs, Days 6–8 brand/product & CRM training, and Days 9–10 live market launch.'
    },
    {
      q: 'What does KYM (Know Your Marketer) verification include?',
      a: 'Every marketer undergoes government-issued ID validation, physical address confirmation, verified guarantor documentation, employment history & reference screening, mandatory digital NDA execution, and receives a scannable QR Digital Marketer ID linked to a live verification portal.'
    },
    {
      q: 'Do we need a separate account or contract with ShotoraAI?',
      a: 'No. ShotoraAI is natively integrated into your Pryce subscription. Pryce provisions your dedicated Business Phone Number, WhatsApp Business channel, and Website AI Chat widget, trains it on your brand knowledge base, and syncs leads directly into your CRM.'
    },
    {
      q: 'How do Stock & Inventory, Product Movement, and Commission Payouts work together?',
      a: 'Field and inside marketers log every customer order, dispatch, sample, and return inside Pryce’s ERP modules. Once sales are verified in the Sales Performance Report, Pryce automatically calculates commissions and disburses payouts directly to marketers’ integrated bank accounts within 48 business hours.'
    }
  ];

  return (
    <div className="pt-8 pb-20">
      {/* Contact Section Header & Form */}
      <ContactSection />

      {/* FAQ Section */}
      <section className="py-20 bg-white border-t border-slate-100">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
              Frequently Asked Questions
            </span>
            <h2 className="text-3xl font-black font-display text-pryce-navy">
              Everything You Need to Know About Partnering With Pryce
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-slate-50 rounded-2xl p-6 border border-slate-200/80 shadow-xs"
              >
                <h3 className="text-base font-bold text-pryce-navy mb-2 flex items-start space-x-2">
                  <HelpCircle className="w-5 h-5 text-pryce-blue shrink-0 mt-0.5" />
                  <span>{faq.q}</span>
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed pl-7">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
