import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const LoginPage: React.FC = () => {
  const { login, verifyOtp, resendOtp, company } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [needsOtp, setNeedsOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resending, setResending] = useState(false);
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
      toast.success('Welcome back! Signed in to your workspace.');
      navigate('/dashboard');
    } else if (result.requiresVerification) {
      setNeedsOtp(true);
      setError(result.message || 'Please verify your email with the 6-digit OTP.');
      toast.info('Please verify your email with the 6-digit OTP sent to your inbox.');
    } else {
      const msg = result.message || 'Invalid email or password.';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await verifyOtp(email, otpCode.trim());
    setSubmitting(false);
    if (res.ok) {
      toast.success(res.message || 'Email verified! Welcome to Pryce.');
      navigate('/dashboard');
    } else {
      const msg = res.message || 'Invalid verification code.';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleResendOtp = async () => {
    setResending(true);
    const res = await resendOtp(email);
    setResending(false);
    if (res.ok) toast.success(res.message || 'New 6-digit OTP sent!');
    else toast.error(res.message || 'Could not resend OTP.');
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

          {needsOtp ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  6-Digit Verification OTP for {email}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full text-center tracking-[0.5em] text-2xl font-black font-mono text-pryce-navy py-3.5 px-4 border-2 border-slate-200 focus:border-pryce-blue rounded-xl focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || otpCode.length !== 6}
                className="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue text-white font-bold text-sm py-3.5 px-6 rounded-xl shadow-md disabled:opacity-50"
              >
                <span>{submitting ? 'Verifying...' : 'Verify OTP & Sign In'}</span>
                {!submitting && <ArrowRight className="w-4 h-4 text-pryce-cyan" />}
              </button>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => setNeedsOtp(false)}
                  className="text-slate-500 hover:underline"
                >
                  ← Back to Login
                </button>
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResendOtp}
                  className="font-bold text-pryce-blue hover:underline disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend OTP'}
                </button>
              </div>
            </form>
          ) : (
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
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-pryce-navy transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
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
          )}

          <div className="mt-6 pt-6 border-t border-slate-100 text-center space-y-3">
            <p className="text-xs sm:text-sm text-slate-600">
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
