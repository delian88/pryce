import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldAlert } from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { useToast } from '../context/ToastContext';

export const ADMIN_TOKEN_KEY = 'pryce_admin_token';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    document.title = 'Super Admin Login | Pryce Control Center';
    if (localStorage.getItem(ADMIN_TOKEN_KEY)) {
      navigate('/admin', { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const msg = data.message || 'Invalid admin credentials.';
        setError(msg);
        toast.error(msg);
        setLoading(false);
        return;
      }
      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      toast.success('Signed in to Super Admin Control Center.');
      navigate('/admin', { replace: true });
    } catch {
      setError('Unable to reach Pryce Admin API.');
      toast.error('Unable to reach Pryce Admin API.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-pryce-deep via-pryce-navy to-[#1e3a8a] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-10 shadow-2xl border border-white/10">
        <div className="flex flex-col items-center text-center mb-8 space-y-3">
          <AnimatedLogo subtitle="Admin Control Center" variant="dashboard" />
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-bold uppercase tracking-wider text-pryce-navy">
            <ShieldAlert className="w-3.5 h-3.5 text-[#2563eb]" />
            <span>Restricted Super Admin Portal</span>
          </div>
          <p className="text-xs text-slate-500">
            Manage companies, packages, subscriptions, payments, live site contents, logo, and audit logs.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@gopryce.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Admin Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-pryce-navy"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-[#2563eb] hover:opacity-95 text-white font-bold text-sm py-3.5 px-6 rounded-xl shadow-md transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In to Admin Dashboard'}</span>
            {!loading && <ArrowRight className="w-4 h-4 text-pryce-cyan" />}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-[#2563eb]">
            ← Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
};
