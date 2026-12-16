import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const COOKIE_KEY = 'pryce_cookie_consent_2026_v1';

export const CookieConsentBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COOKIE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  const choose = (choice: 'all' | 'essential') => {
    try {
      localStorage.setItem(COOKIE_KEY, JSON.stringify({ choice, acceptedAt: new Date().toISOString(), version: '2026-v1' }));
    } catch {
      // ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-4xl mx-auto bg-[#1e2756] text-white rounded-2xl p-4 sm:p-5 shadow-2xl border border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
        <div className="text-xs text-blue-100 leading-relaxed">
          <strong className="text-white">NDPA Cookie &amp; Pixel Consent:</strong> We use essential cookies for workspace security and only load analytics/marketing pixels (Meta Pixel, GA4) with your explicit consent. Read our{' '}
          <Link to="/legal/privacy" className="underline text-sky-300 font-semibold">Privacy Policy</Link> &amp;{' '}
          <Link to="/legal/dpa" className="underline text-sky-300 font-semibold">DPA</Link>.
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => choose('essential')}
          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
        >
          Essential Only
        </button>
        <button
          type="button"
          onClick={() => choose('all')}
          className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-blue-500 text-xs font-bold text-white shadow-sm"
        >
          Accept All
        </button>
      </div>
    </div>
  );
};
