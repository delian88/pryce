import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { aboutContent, siteMetadata } from '../data/content';
import { ShieldCheck, Target, Zap, Globe, CheckCircle2, ArrowRight, Award, Users } from 'lucide-react';

interface Props {
  onOpenEvaluation: () => void;
}

export const AboutPage: React.FC<Props> = ({ onOpenEvaluation }) => {
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "About Us | Pryce Intercontinental Services Ltd";
  }, []);

  return (
    <div className="pt-8 pb-20">
      {/* Hero Banner */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-white py-16 lg:py-24 xl:py-28 2xl:py-32 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100/80 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              <span>{aboutContent.badge}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-black font-display text-pryce-navy tracking-tight leading-[1.15]">
              {aboutContent.title}
            </h1>

            <p className="text-xl text-slate-700 leading-relaxed font-medium">
              {aboutContent.lead}
            </p>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
              {aboutContent.body}
            </p>

            <div className="pt-4 flex flex-wrap gap-4">
              <button
                onClick={onOpenEvaluation}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-base px-7 py-3.5 rounded-xl shadow-md transition-all"
              >
                <span>Partner With Pryce</span>
                <ArrowRight className="w-5 h-5 text-pryce-cyan" />
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-base px-6 py-3.5 rounded-xl transition-colors"
              >
                <span>Contact Operations</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Key Stats Bar */}
      <section className="py-12 bg-pryce-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {aboutContent.stats.map((s, idx) => (
              <div key={idx} className="space-y-1">
                <div className="text-3xl sm:text-4xl font-black text-pryce-cyan font-display">
                  {s.value}
                </div>
                <div className="text-xs sm:text-sm text-slate-300 font-medium">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Narrative Section with Image */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="text-xs font-bold uppercase tracking-wider text-pryce-blue">
                Our Operating Philosophy
              </span>
              <h2 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy">
                Built for High-Growth Enterprises That Require Speed & Precision
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Traditional outsourcing often suffers from disconnect, low quality control, and rigid contracts. Pryce was designed from the ground up to solve this: we embed dedicated, highly-trained professionals who adopt your brand voice, KPIs, and tech stack seamlessly.
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Whether deploying 5 multilingual BDRs for an international SaaS expansion or building out an end-to-end 24/7 customer care squad, we guarantee transparency, rigor, and executive accountability at every milestone.
              </p>

              <div className="space-y-3 pt-2">
                <div className="flex items-start space-x-3 text-sm text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Multilingual Talent Hubs across English, Spanish, German, French, and regional languages.</span>
                </div>
                <div className="flex items-start space-x-3 text-sm text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Transparent daily and weekly KPI tracking with CRM data hygiene enforcement.</span>
                </div>
                <div className="flex items-start space-x-3 text-sm text-slate-700">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>Zero recruitment lag: deploy pre-vetted squads in as few as 14 business days.</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-100">
                <img
                  src="/assets/modern-equipped-computer-lab-1024x683.jpg"
                  alt="Pryce State-of-the-Art Operations Facility"
                  className="w-full h-[400px] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h3 className="text-3xl font-black font-display text-pryce-navy">
            Partner With an Agile Outsourcing Leader
          </h3>
          <p className="text-base text-slate-600 max-w-2xl mx-auto">
            Ready to streamline operations, reduce overhead, and accelerate revenue? Our commercial leadership is ready to design your operational blueprint.
          </p>
          <div>
            <button
              onClick={onOpenEvaluation}
              className="bg-pryce-navy hover:bg-pryce-dark text-white font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all"
            >
              Get a Free Operational Evaluation
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
