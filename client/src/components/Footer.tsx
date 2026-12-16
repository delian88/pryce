import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { coreSolutions, siteMetadata } from '../data/content';
import { useSiteConfig } from '../context/SiteConfigContext';

export const Footer: React.FC = () => {
  const { settings } = useSiteConfig();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setStatus('loading');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setStatus('success');
        setMessage(data.message || 'Subscribed successfully!');
        setEmail('');
      } else {
        setStatus('error');
        setMessage(data.message || 'Please enter a valid email address.');
      }
    } catch {
      setStatus('error');
      setMessage('Failed to connect. Please try again later.');
    }
  };

  return (
    <footer className="bg-pryce-deep text-slate-300 pt-16 pb-12 xl:pt-20 xl:pb-16 border-t border-white/10 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-pryce-blue/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 sm:gap-12 pb-14 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-5">
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md flex items-center justify-center bg-pryce-navy">
                <img
                  src={settings.logoUrl || '/assets/favicon-128x128.png'}
                  alt="Pryce Emblem"
                  className="w-8 h-8 object-contain"
                />
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black font-display tracking-tight text-white leading-none">
                  Pryce
                </span>
                <span className="text-[10px] font-semibold tracking-wider text-pryce-cyan uppercase mt-0.5">
                  Intercontinental Services Ltd
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed pr-6">
              {settings.footerTagline}
            </p>

            <div className="pt-2 flex items-center space-x-3 text-xs text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>KYM Verified Talent · 99.5% Platform Uptime · NDPA Data Protection Aligned</span>
            </div>
          </div>

          {/* Core Solutions */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display">
              Solutions
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              {coreSolutions.map((s) => (
                <li key={s.id}>
                  <Link
                    to={s.slug}
                    className="hover:text-pryce-cyan transition-colors flex items-center group"
                  >
                    <span className="group-hover:translate-x-1 transition-transform">
                      {s.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display">
              Company
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/how-we-work" className="hover:text-pryce-cyan transition-colors">
                  How We Work
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-pryce-cyan transition-colors">
                  Pricing & Subscription Plans
                </Link>
              </li>
              <li>
                <Link to="/advisor" className="hover:text-pryce-cyan transition-colors">
                  Pryce Advisor (Free AI Plan)
                </Link>
              </li>
              <li>
                <Link to="/legal/privacy" className="hover:text-pryce-cyan transition-colors">
                  Privacy Policy (NDPA)
                </Link>
              </li>
              <li>
                <Link to="/legal/terms" className="hover:text-pryce-cyan transition-colors">
                  Terms &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link to="/legal/dpa" className="hover:text-pryce-cyan transition-colors">
                  Data Processing Agreement
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-pryce-cyan transition-colors">
                  About Pryce
                </Link>
              </li>
              <li>
                <a href="/#subscription-pillars" className="hover:text-pryce-cyan transition-colors">
                  6 Core Subscription Pillars
                </a>
              </li>
              <li>
                <Link to="/contact" className="hover:text-pryce-cyan transition-colors">
                  Contact & Locations
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter & Contact Info */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-display">
              Stay Informed
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Get our monthly briefing on commercial acceleration, BDR metrics, and omnichannel retention.
            </p>

            <form onSubmit={handleNewsletter} className="space-y-2">
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter business email"
                  required
                  className="w-full bg-slate-900/80 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-pryce-cyan pr-10"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-pryce-blue hover:bg-blue-600 rounded-lg text-white transition-colors flex items-center justify-center disabled:opacity-50"
                  aria-label="Subscribe"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {status === 'success' && (
                <div className="flex items-center space-x-1.5 text-xs text-emerald-400 pt-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{message}</span>
                </div>
              )}
              {status === 'error' && (
                <div className="text-xs text-rose-400 pt-1">
                  {message}
                </div>
              )}
            </form>

            <div className="pt-3 space-y-2 text-xs text-slate-400">
              <div className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-pryce-cyan" />
                <a href="tel:+18005827923" className="hover:text-white transition-colors">
                  {siteMetadata.phone}
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-3.5 h-3.5 text-pryce-cyan" />
                <a href={`mailto:${siteMetadata.email}`} className="hover:text-white transition-colors">
                  {siteMetadata.email}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 space-y-4 md:space-y-0">
          <div>
            © {siteMetadata.year} Pryce Intercontinental Services Ltd. All Rights Reserved.
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 pt-2 md:pt-0">
            <span className="hover:text-slate-400 cursor-pointer">Terms & Conditions</span>
            <span className="hover:text-slate-400 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-400 cursor-pointer">Cookie Policy</span>
            <span className="hover:text-slate-400 cursor-pointer">Security Compliance</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
