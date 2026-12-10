import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building,
  User,
  Mail,
  Phone,
  Lock,
  Briefcase,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const RegisterPage: React.FC = () => {
  const { register, verifyOtp, resendOtp, company } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState<'register' | 'otp'>('register');
  const [pendingEmail, setPendingEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resending, setResending] = useState(false);

  const [formData, setFormData] = useState({
    companyName: '',
    contactName: '',
    email: '',
    phone: '',
    industry: 'FMCG & Retail Distribution',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    document.title = 'Register Your Company — 7-Day Free Trial | Pryce';
    if (company) {
      navigate('/dashboard', { replace: true });
    }
  }, [company, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const result = await register({
      companyName: formData.companyName,
      contactName: formData.contactName,
      email: formData.email,
      phone: formData.phone,
      industry: formData.industry,
      password: formData.password
    });
    setSubmitting(false);

    if (result.ok) {
      if (result.requiresVerification) {
        setPendingEmail(result.email || formData.email);
        setStep('otp');
        toast.success(result.message || '6-digit verification OTP sent to your email!');
      } else {
        toast.success('Company registered! Your 7-day full-access trial is active.');
        navigate('/dashboard');
      }
    } else {
      const msg = result.message || 'Registration failed.';
      setError(msg);
      toast.error(msg);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otpCode.trim())) {
      const msg = 'Please enter the 6-digit numeric OTP from your email.';
      setError(msg);
      toast.error(msg);
      return;
    }
    setSubmitting(true);
    const res = await verifyOtp(pendingEmail, otpCode.trim());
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
    const res = await resendOtp(pendingEmail);
    setResending(false);
    if (res.ok) {
      toast.success(res.message || 'New verification code sent!');
    } else {
      toast.error(res.message || 'Could not resend OTP.');
    }
  };

  return (
    <section className="py-12 lg:py-20 bg-gradient-to-b from-slate-50 via-white to-slate-50 min-h-[calc(100vh-140px)]">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Trial Benefits */}
          <div className="lg:col-span-5 space-y-6">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-xs font-bold text-pryce-blue uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5" />
              <span>7-Day Full-Access Free Trial</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black font-display text-pryce-navy tracking-tight leading-tight">
              Register Your Company &amp; Launch Your Workspace
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Get immediate 7-day full access to all 6 Pryce platform modules. After 7 days, your company retains access to 2 core modules (Recruitment &amp; KYM and CRM &amp; Sales ERP) until you activate a subscription.
            </p>

            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-soft space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-pryce-navy">
                All 6 Modules Unlocked During Your 7-Day Trial
              </div>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>1. Recruitment, Screening &amp; KYM</strong> (stays unlocked after trial)</span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>2. Brand &amp; Product Training (LMS)</strong></span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>3. AI Marketing Tools Suite</strong> (Email, E-Brochures, AI Digital, Social, E-Flyers)</span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>4. CRM, Sales &amp; Commission ERP</strong> (stays unlocked after trial)</span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>5. Stock, Inventory &amp; Product Movement</strong></span>
                </li>
                <li className="flex items-start space-x-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span><strong>6. Integrated ShotoraAI Call Center</strong> (Phone, WhatsApp, Web Chat)</span>
                </li>
              </ul>

              <div className="pt-3 border-t border-slate-100 flex items-center space-x-2 text-xs text-slate-500">
                <ShieldCheck className="w-4 h-4 text-pryce-blue shrink-0" />
                <span>No credit card required to start your 7-day trial.</span>
              </div>
            </div>
          </div>

          {/* Right: Registration Form OR 6-Digit OTP Verification */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/80 shadow-card">
            {step === 'otp' ? (
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-50 text-xs font-bold text-[#2563eb]">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Verification Required</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black font-display text-pryce-navy">
                    Enter 6-Digit Verification OTP
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    We sent a 6-digit verification code to{' '}
                    <span className="font-bold text-pryce-navy">{pendingEmail}</span>. Enter it below to verify your email, receive your Welcome Email, and launch your 7-day trial dashboard.
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      6-Digit Verification Code *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="w-full text-center tracking-[0.6em] text-2xl sm:text-3xl font-black font-mono text-pryce-navy py-4 px-4 border-2 border-slate-200 focus:border-[#2563eb] rounded-2xl focus:outline-none bg-slate-50 focus:bg-white transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || otpCode.length !== 6}
                    className="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl shadow-md transition-all disabled:opacity-50"
                  >
                    <span>{submitting ? 'Verifying Code...' : 'Verify Email & Open Dashboard'}</span>
                    {!submitting && <ArrowRight className="w-4 h-4 text-pryce-cyan" />}
                  </button>
                </form>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
                  <span>Didn’t receive the email? Check spam or resend:</span>
                  <button
                    type="button"
                    disabled={resending}
                    onClick={handleResendOtp}
                    className="font-bold text-[#2563eb] hover:underline disabled:opacity-50"
                  >
                    {resending ? 'Sending new OTP...' : 'Resend 6-Digit OTP'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-2xl font-black font-display text-pryce-navy mb-1">
                  Create Company Account
                </h2>
            <p className="text-xs sm:text-sm text-slate-500 mb-6">
              Already registered?{' '}
              <Link to="/login" className="text-pryce-blue font-bold hover:underline">
                Log in to your dashboard
              </Link>
            </p>

            {error && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company Name *
                  </label>
                  <div className="relative">
                    <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={formData.companyName}
                      onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                      placeholder="e.g. Horizon Foods Ltd"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Contact Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={formData.contactName}
                      onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                      placeholder="e.g. Tunde Adeyemi"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Work Email *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+234 800 000 0000"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Industry / Sector
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <select
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue bg-white"
                  >
                    <option value="FMCG & Retail Distribution">FMCG &amp; Retail Distribution</option>
                    <option value="Financial Services & Fintech">Financial Services &amp; Fintech</option>
                    <option value="Real Estate & Construction">Real Estate &amp; Construction</option>
                    <option value="B2B SaaS & Technology">B2B SaaS &amp; Technology</option>
                    <option value="Healthcare & Pharmaceuticals">Healthcare &amp; Pharmaceuticals</option>
                    <option value="Logistics & Telecoms">Logistics &amp; Telecoms</option>
                    <option value="Other Commercial Enterprise">Other Commercial Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="Min. 8 characters"
                      className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-pryce-navy transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Confirm Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                      placeholder="Re-enter password"
                      className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-pryce-navy transition-colors"
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm sm:text-base py-3.5 px-6 rounded-xl shadow-md transition-all disabled:opacity-50 mt-2"
              >
                <span>{submitting ? 'Creating Workspace...' : 'Start 7-Day Free Trial'}</span>
                {!submitting && <ArrowRight className="w-4 h-4 text-pryce-cyan" />}
              </button>
            </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
