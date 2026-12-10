import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Send, Building, Mail, User, Layers, Users } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useToast } from '../context/ToastContext';

interface EvaluationModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTier?: string;
  defaultBillingCycle?: 'weekly' | 'monthly' | 'annual';
}

export const EvaluationModal: React.FC<EvaluationModalProps> = ({
  isOpen,
  onClose,
  defaultTier = 'Pryce Scale (6–25 Marketers)',
  defaultBillingCycle = 'monthly'
}) => {
  const toast = useToast();
  const [formData, setFormData] = useState({
    fullName: '',
    workEmail: '',
    companyName: '',
    subscriptionTier: defaultTier,
    billingCycle: defaultBillingCycle,
    marketerCount: '6-15',
    primaryFocus: 'All-in-One Subscription Platform',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submissionId, setSubmissionId] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        subscriptionTier: defaultTier || prev.subscriptionTier,
        billingCycle: defaultBillingCycle || prev.billingCycle
      }));
    }
  }, [isOpen, defaultTier, defaultBillingCycle]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setSubmitted(true);
        setSubmissionId(data.submissionId);
        toast.success('Subscription proposal request received!');
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 }
          });
        } catch { }
      } else {
        const msg = data.errors?.formErrors?.[0] || data.message || 'Please check your inputs.';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } catch {
      const msg = 'Failed to connect to Pryce subscription desk. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setFormData({
      fullName: '',
      workEmail: '',
      companyName: '',
      subscriptionTier: defaultTier,
      billingCycle: defaultBillingCycle,
      marketerCount: '6-15',
      primaryFocus: 'All-in-One Subscription Platform',
      notes: ''
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-pryce-deep/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="relative bg-white rounded-2xl sm:rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-4">
        {/* Header gradient banner */}
        <div className="bg-gradient-to-r from-pryce-navy via-pryce-blue to-pryce-cyan px-4 sm:px-6 py-5 sm:py-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 sm:top-5 right-4 sm:right-5 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-1.5 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold mb-2">
            <span>Commercial Subscription Onboarding</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold font-display text-white pr-8">
            Start Your Pryce Subscription
          </h3>
          <p className="text-xs text-white/85 mt-1 leading-relaxed">
            Receive a tailored B2B Subscription Proposal covering KYM-vetted marketers, AI marketing tools, ERP/inventory modules, and integrated ShotoraAI channels.
          </p>
        </div>

        {submitted ? (
          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h4 className="text-xl font-bold font-display text-pryce-navy">
              Subscription Request Received!
            </h4>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
              Thank you for choosing Pryce Intercontinental Services Ltd. Our commercial director is preparing your custom{' '}
              <span className="font-semibold text-pryce-navy">{formData.subscriptionTier}</span> proposal and will reach out to{' '}
              <span className="font-semibold text-pryce-navy">{formData.workEmail}</span> within 24 hours.
            </p>
            {submissionId && (
              <div className="inline-block bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-500 font-mono">
                Reference ID: {submissionId}
              </div>
            )}
            <div className="pt-4">
              <button
                onClick={handleReset}
                className="bg-pryce-navy text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-pryce-dark transition-colors shadow-md"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
            {errorMsg && (
              <div className="bg-rose-50 text-rose-700 p-3 rounded-xl text-xs font-medium border border-rose-200">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Adebayo Adeyemi"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Work Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={formData.workEmail}
                    onChange={(e) => setFormData({ ...formData, workEmail: e.target.value })}
                    placeholder="you@company.com"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                  />
                </div>
              </div>
            </div>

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
                    placeholder="Your Company Ltd"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estimated Vetted Marketers
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <select
                    value={formData.marketerCount}
                    onChange={(e) => setFormData({ ...formData, marketerCount: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue bg-white"
                  >
                    <option value="1-5">1 – 5 Marketers (Growth)</option>
                    <option value="6-15">6 – 15 Marketers (Scale)</option>
                    <option value="16-25">16 – 25 Marketers (Scale)</option>
                    <option value="25+">25+ Marketers (Enterprise)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subscription Tier *
                </label>
                <div className="relative">
                  <Layers className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <select
                    value={formData.subscriptionTier}
                    onChange={(e) => setFormData({ ...formData, subscriptionTier: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue bg-white"
                  >
                    <option value="Pryce Growth (1–5 Marketers)">Pryce Growth (1–5 Marketers)</option>
                    <option value="Pryce Scale (6–25 Marketers)">Pryce Scale (6–25 Marketers)</option>
                    <option value="Pryce Enterprise (25+ Marketers)">Pryce Enterprise (25+ Marketers)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Billing Preference
                </label>
                <select
                  value={formData.billingCycle}
                  onChange={(e) =>
                    setFormData({ ...formData, billingCycle: e.target.value as 'weekly' | 'monthly' | 'annual' })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue bg-white"
                >
                  <option value="weekly">Weekly Billing</option>
                  <option value="monthly">Monthly Billing</option>
                  <option value="annual">Yearly Billing (Save 15%)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Goals, Territories & Add-On Requirements (Optional)
              </label>
              <textarea
                rows={3}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="E.g., Need 10 KYM-vetted field marketers, live warehouse stock & product movement tracking, and ShotoraAI Phone + WhatsApp setup..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
              ></textarea>
            </div>

            <div className="pt-2 flex items-center justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm px-6 py-2.5 rounded-xl shadow-md transition-all duration-200 disabled:opacity-50"
              >
                {loading ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Request Subscription Proposal</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
