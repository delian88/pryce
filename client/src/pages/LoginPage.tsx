import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, company } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Company Login | Pryce Intercontinental Services Ltd';
    if (company) {
      navigate('/dashboard', { replace: true });
    }
  }, [company, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await login(email, password);
    setSubmitting(false);

    if (result.ok) {
      navigate('/dashboard');
    } else {
      setError(result.message || 'Invalid email or password.');
    }
  };

  return (
    <section className="py-14 lg:py-24 bg-gradient-to-b from-slate-50 via-white to-slate-50 min-h-[calc(100vh-140px)] flex items-center">
      <div className="w-full max-w-md mx-auto px-4 sm:px-6">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-card">
          <div className="text-center mb-8 space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-pryce-navy mx-auto flex items-center justify-center shadow-md">
              <img
                src="/assets/favicon-128x128.png"
                alt="Pryce"
                className="w-8 h-8 object-contain"
              />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy">
              Company Dashboard Login
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Sign in to manage your KYM marketers, AI marketing tools, ERP, and ShotoraAI channels.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
              {!submitting && <ArrowRight className="w-4 h-4 text-pryce-cyan" />}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-100 space-y-4">
            {/* Quick Demo Accounts */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-pryce-navy">
                Instant Demo Access (Click to Sign In)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={async () => {
                    setEmail('demo@pryceintercontinental.com');
                    setPassword('PryceDemo123!');
                    setError('');
                    setSubmitting(true);
                    const res = await login('demo@pryceintercontinental.com', 'PryceDemo123!');
                    setSubmitting(false);
                    if (res.ok) navigate('/dashboard');
                    else setError(res.message || 'Demo login failed.');
                  }}
                  className="text-left p-2.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-pryce-blue/40 transition-colors"
                >
                  <div className="text-xs font-bold text-pryce-navy">7-Day Trial Demo</div>
                  <div className="text-[10px] text-emerald-600 font-semibold">All 6 modules unlocked</div>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={async () => {
                    setEmail('expired@pryceintercontinental.com');
                    setPassword('PryceDemo123!');
                    setError('');
                    setSubmitting(true);
                    const res = await login('expired@pryceintercontinental.com', 'PryceDemo123!');
                    setSubmitting(false);
                    if (res.ok) navigate('/dashboard');
                    else setError(res.message || 'Demo login failed.');
                  }}
                  className="text-left p-2.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 transition-colors"
                >
                  <div className="text-xs font-bold text-pryce-navy">After-7-Days Demo</div>
                  <div className="text-[10px] text-amber-700 font-semibold">2 modules only (4 locked)</div>
                </button>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 text-center">
              New to Pryce?{' '}
              <Link to="/register" className="text-pryce-blue font-bold hover:underline">
                Register for a 7-day free trial
              </Link>
            </p>
            <div className="flex items-center justify-center space-x-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>7-day full access · 2 modules free thereafter</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
