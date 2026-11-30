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
      q: 'How fast can Pryce deploy a dedicated marketing or BDR squad?',
      a: 'Depending on language requirements and vertical specialization, our dedicated squads are typically recruited, trained on your playbooks, and integrated into your CRM within 10 to 14 business days.'
    },
    {
      q: 'How does Pryce ensure brand alignment and communication quality?',
      a: 'We implement rigorous QA scoring, daily call calibrations, and dedicated Team Leads who report directly to your internal commercial managers. Our agents represent your brand exclusively and use your company email domain and internal communication tools.'
    },
    {
      q: 'What languages does your multilingual contact center support?',
      a: 'Our operational hubs support over 28 languages, with native proficiency in English, Spanish, French, German, Italian, Portuguese, and key regional European dialects.'
    },
    {
      q: 'Can we scale our team size up or down seasonally?',
      a: 'Yes. Agile commercial scaling is one of our primary core advantages. We allow organizations to expand squads for product launches or seasonal peaks and scale back without incurring severance costs or employment liability.'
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
