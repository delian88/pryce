import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, TrendingUp, Users, Headphones, Zap } from 'lucide-react';
import { aboutContent } from '../data/content';

interface HeroProps {
  onOpenEvaluation: () => void;
}

const rotatingKeywords = [
  'Customer Experience',
  'Marketing-Led Growth',
  'Dedicated Sales Reps',
  'Revenue Acceleration',
  'Omnichannel CX'
];

export const Hero: React.FC<HeroProps> = ({ onOpenEvaluation }) => {
  const [keywordIndex, setKeywordIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setKeywordIndex((prev) => (prev + 1) % rotatingKeywords.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24 xl:pt-16 xl:pb-28 bg-gradient-to-b from-slate-50/70 via-white to-slate-50/50">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-gradient-to-br from-pryce-cyan/15 to-pryce-blue/10 rounded-full blur-3xl pointer-events-none animate-pulseGlow" />
      <div className="absolute -bottom-10 left-10 w-96 h-96 bg-pryce-navy/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 xl:gap-12 items-center">
          
          {/* Left Column: Messaging & Value Prop */}
          <div className="lg:col-span-7 space-y-5 lg:space-y-6 text-left">
            {/* Top pill badge matching MarKam's "Efficiency. Growth. Innovation." */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="inline-flex items-center space-x-2.5 px-3.5 sm:px-4 py-2 rounded-full bg-blue-50 border border-blue-100/80 shadow-xs max-w-full"
            >
              <span className="flex h-2 w-2 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pryce-cyan opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-pryce-blue"></span>
              </span>
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-pryce-navy whitespace-nowrap">
                Efficiency · Growth · Innovation
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-[11px] sm:text-xs font-medium text-slate-600 truncate">
                Agile Enterprise Outsourcing
              </span>
            </motion.div>

            {/* Main Headline with Animated Rotating Text Transition */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
              className="text-2xl sm:text-4xl md:text-5xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-black font-display text-pryce-navy tracking-tight leading-[1.18] break-words"
            >
              Your Agile Outsourcing &{' '}
              <span className="relative inline-flex overflow-hidden align-baseline min-h-[1.22em]">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={keywordIndex}
                    initial={{ y: '100%', opacity: 0, filter: 'blur(5px)' }}
                    animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
                    exit={{ y: '-100%', opacity: 0, filter: 'blur(5px)' }}
                    transition={{
                      duration: 0.45,
                      ease: [0.16, 1, 0.3, 1]
                    }}
                    className="gradient-text inline-block whitespace-nowrap pb-0.5"
                  >
                    {rotatingKeywords[keywordIndex]}
                  </motion.span>
                </AnimatePresence>
              </span>{' '}
              Partner
            </motion.h1>

            {/* Sub-headline strictly incorporating the user's About Us content */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.25, ease: 'easeOut' }}
              className="text-sm sm:text-base lg:text-base xl:text-lg text-slate-600 leading-relaxed font-normal max-w-2xl xl:max-w-3xl"
            >
              Pryce Intercontinental Services Ltd (Pryce) is an agile outsourcing and customer experience partner built for modern enterprises. We help ambitious organizations streamline operations, reduce overhead, and accelerate revenue through dedicated multilingual teams and data-driven workflows.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35, ease: 'easeOut' }}
              className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 max-w-2xl shadow-xs"
            >
              <p className="text-xs sm:text-sm text-slate-700 font-medium leading-normal flex items-start space-x-2.5">
                <CheckCircle2 className="w-4 sm:w-5 h-4 sm:h-5 text-pryce-blue shrink-0 mt-0.5" />
                <span>
                  Acting as a seamless extension of your internal structure, Pryce transforms customer touchpoints and sales pipelines into measurable competitive advantages.
                </span>
              </p>
            </motion.div>

            {/* Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.45, ease: 'easeOut' }}
              className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center space-y-3 sm:space-y-0 sm:space-x-4"
            >
              <button
                onClick={onOpenEvaluation}
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2.5 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm sm:text-base px-6 sm:px-7 py-3.5 sm:py-4 rounded-xl shadow-card hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 text-center shrink-0"
              >
                <span>Get a Free Evaluation</span>
                <ArrowRight className="w-4 sm:w-5 h-4 sm:h-5 text-pryce-cyan" />
              </button>

              <a
                href="#solutions-grid"
                className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm sm:text-base px-5 sm:px-6 py-3.5 sm:py-4 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all duration-200 text-center shrink-0"
              >
                <span>Explore Solutions</span>
              </a>
            </motion.div>

            {/* Trust highlights */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.55, ease: 'easeOut' }}
              className="pt-4 grid grid-cols-3 gap-2 sm:gap-4 border-t border-slate-200/70 max-w-xl"
            >
              <div className="flex flex-col">
                <span className="text-xl sm:text-2xl xl:text-3xl font-black text-pryce-navy font-display">98.5%</span>
                <span className="text-[10px] sm:text-xs xl:text-sm text-slate-500 font-medium">Client Retention</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl sm:text-2xl xl:text-3xl font-black text-pryce-blue font-display">3.4x</span>
                <span className="text-[10px] sm:text-xs xl:text-sm text-slate-500 font-medium">Pipeline Velocity</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl sm:text-2xl xl:text-3xl font-black text-pryce-navy font-display">24/7</span>
                <span className="text-[10px] sm:text-xs xl:text-sm text-slate-500 font-medium">Multilingual SLA</span>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Visual Composition with MarKam Assets & Floating Badges */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
            className="lg:col-span-5 relative w-full"
          >
            <div className="relative mx-auto max-w-md lg:max-w-none w-full">
              
              {/* Outer decorative framing */}
              <div className="absolute inset-0 bg-gradient-to-tr from-pryce-blue/20 via-pryce-cyan/20 to-transparent rounded-3xl blur-xl -z-10"></div>

              {/* Main Image Container */}
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-900 w-full">
                <img
                  src="/assets/two-business-young-successful-workers-collaborate-together-coworking-space-scaled.jpg"
                  alt="Pryce dedicated team collaborating in modern operations center"
                  className="w-full h-[380px] sm:h-[440px] lg:h-[460px] xl:h-[500px] 2xl:h-[560px] object-cover object-center filter brightness-[0.95] contrast-[1.05] hover:scale-105 transition-transform duration-700"
                />

                {/* Gradient vignette overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-pryce-navy/80 via-transparent to-black/20 pointer-events-none"></div>

                {/* Bottom Overlay Label */}
                <div className="absolute bottom-4 left-4 right-4 p-3.5 sm:p-4 rounded-2xl glass-dark border border-white/20 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-pryce-cyan uppercase tracking-wider">
                        Dedicated Squads
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white">
                        Multilingual Inbound & Outbound Teams
                      </div>
                    </div>
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-pryce-blue flex items-center justify-center shadow-md shrink-0 ml-2">
                      <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Card 1: Marketing-Led Growth (Top Left - safe positioning) */}
              <div className="hidden sm:flex absolute -top-4 -left-2 lg:-top-4 lg:-left-3 xl:-top-5 xl:-left-4 bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-card border border-slate-100 items-center space-x-3 max-w-[200px] xl:max-w-[220px] animate-float z-20">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-pryce-blue flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-800">
                    Marketing-Led
                  </div>
                  <div className="text-[10px] xl:text-[11px] text-slate-500 font-medium leading-tight">
                    Demand Generation & Qualified Pipeline
                  </div>
                </div>
              </div>

              {/* Floating Card 2: BDR & Sales Rep Squads (Bottom Right - aligned right so it never overflows) */}
              <div className="hidden sm:flex absolute -bottom-4 right-0 lg:-bottom-4 lg:right-0 xl:-bottom-5 xl:right-0 bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-card border border-slate-100 items-center space-x-3 max-w-[210px] xl:max-w-[230px] animate-float-slow z-20">
                <div className="w-9 h-9 rounded-xl bg-cyan-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-800">
                    BDR Outsourcing
                  </div>
                  <div className="text-[10px] xl:text-[11px] text-slate-500 font-medium leading-tight">
                    Pre-vetted Sales Appointments Booked
                  </div>
                </div>
              </div>

            </div>
          </motion.div>

        </div>

        {/* Client Logos / Trust ticker */}
        <div className="mt-16 pt-10 border-t border-slate-200/80">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center mb-6">
            Trusted by Ambitious Enterprises Across Tech, B2B, Retail, & Financial Services
          </p>
          <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 opacity-75 grayscale hover:grayscale-0 transition-all duration-300">
            <span className="text-base font-bold tracking-tight text-slate-600 flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-pryce-blue"></span>
              <span>VERTEX GLOBAL</span>
            </span>
            <span className="text-base font-bold tracking-tight text-slate-600 flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-pryce-cyan"></span>
              <span>NOVASOFT CLOUD</span>
            </span>
            <span className="text-base font-bold tracking-tight text-slate-600 flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
              <span>AURA COMMERCE</span>
            </span>
            <span className="text-base font-bold tracking-tight text-slate-600 flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              <span>STRIDE VENTURES</span>
            </span>
            <span className="text-base font-bold tracking-tight text-slate-600 flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>EQUITY PRIME CX</span>
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};
