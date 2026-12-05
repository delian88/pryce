import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, Clock, Globe } from 'lucide-react';
import { siteMetadata, coreSolutions } from '../data/content';
import { useToast } from '../context/ToastContext';

export const ContactSection: React.FC = () => {
  const toast = useToast();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    service: 'Marketing Outsourcing',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submissionId, setSubmissionId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setSubmitted(true);
        setSubmissionId(data.submissionId);
        toast.success('Message sent! Our commercial director will contact you within 24 hours.');
      } else {
        const msg = data.message || 'Please check the information entered and try again.';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } catch {
      const msg = 'Network error. Unable to send inquiry right now.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="contact" className="py-16 lg:py-24 xl:py-28 bg-slate-50 relative overflow-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-4">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-blue-100 text-xs font-bold text-pryce-navy uppercase tracking-wider">
            <span>Direct Commercial Channel</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-display text-pryce-navy tracking-tight">
            Connect With Our Outsourcing Leadership
          </h2>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            Ready to deploy dedicated marketing squads, inside sales teams, or 24/7 omnichannel CX? Speak directly with our commercial strategists.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Left Column: Contact Cards */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-pryce-navy text-white rounded-3xl p-5 sm:p-8 shadow-card relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-pryce-cyan/10 rounded-full blur-2xl pointer-events-none"></div>

              <h3 className="text-xl sm:text-2xl font-bold font-display text-white mb-6">
                Global Operations Center
              </h3>

              <div className="space-y-6 text-sm">
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-pryce-cyan" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block uppercase font-bold">
                      Direct Inquiries
                    </span>
                    <a
                      href={`tel:${siteMetadata.phone}`}
                      className="text-base font-bold text-white hover:text-pryce-cyan transition-colors"
                    >
                      {siteMetadata.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-pryce-cyan" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block uppercase font-bold">
                      Commercial & RFP Desk
                    </span>
                    <a
                      href={`mailto:${siteMetadata.email}`}
                      className="text-base font-bold text-white hover:text-pryce-cyan transition-colors"
                    >
                      {siteMetadata.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-pryce-cyan" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block uppercase font-bold">
                      Corporate Gateway
                    </span>
                    <p className="text-sm text-slate-200 font-medium">
                      {siteMetadata.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-pryce-cyan" />
                  </div>
                  <div>
                    <span className="text-xs text-slate-400 block uppercase font-bold">
                      Operational Coverage
                    </span>
                    <p className="text-sm text-slate-200 font-medium">
                      24/7 Follow-the-Sun Multilingual Support
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/15 flex items-center space-x-3 text-xs text-slate-300">
                <Globe className="w-4 h-4 text-pryce-cyan shrink-0" />
                <span>Serving North America, United Kingdom, Europe & Global Markets</span>
              </div>
            </div>

            {/* Quick response guarantee */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Strict 24-Hour SLA Response
                </h4>
                <p className="text-xs text-slate-500">
                  Every inquiry is reviewed by a Senior Commercial Director. No automated runarounds.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-10 shadow-soft border border-slate-200/80">
            {submitted ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h3 className="text-2xl font-bold font-display text-pryce-navy">
                  Message Sent Successfully!
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you for contacting Pryce Intercontinental Services Ltd. Your dedicated commercial account manager will reach out within 24 hours.
                </p>
                {submissionId && (
                  <div className="inline-block bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-500 font-mono">
                    Ticket ID: {submissionId}
                  </div>
                )}
                <div className="pt-4">
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({
                        fullName: '',
                        email: '',
                        phone: '',
                        company: '',
                        service: 'Marketing Outsourcing',
                        message: ''
                      });
                    }}
                    className="bg-pryce-navy text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-pryce-dark transition-colors shadow-md"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h3 className="text-2xl font-bold font-display text-pryce-navy">
                  Send Us a Direct Message
                </h3>
                <p className="text-xs text-slate-500">
                  Fill in your requirements below to discuss customized squad deployment or operational audits.
                </p>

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
                    <input
                      type="text"
                      required
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      placeholder="e.g. Elena Rostova"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Business Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="elena@enterprise.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+1 (555) 000-0000"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      placeholder="Company / Brand"
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Service of Interest *
                  </label>
                  <select
                    value={formData.service}
                    onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue bg-white"
                  >
                    {coreSolutions.map((s) => (
                      <option key={s.id} value={s.title}>
                        {s.title}
                      </option>
                    ))}
                    <option value="Custom Enterprise Solution">Custom Enterprise Multilingual Squad</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Message / Operational Scope *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Describe your current targets, campaign timeline, or outsourcing requirements..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-pryce-blue"
                  ></textarea>
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-pryce-navy to-pryce-blue hover:from-pryce-dark hover:to-blue-700 text-white font-bold text-sm px-8 py-3.5 rounded-xl shadow-md transition-all duration-200 disabled:opacity-50"
                  >
                    {loading ? (
                      <span>Sending...</span>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

        </div>

      </div>
    </section>
  );
};
