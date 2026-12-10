import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Megaphone,
  Mail,
  FileImage,
  Share2,
  Send,
  Trash2,
  Wand2
} from 'lucide-react';
import { CampaignHub } from './CampaignHub';
import { CollateralStudio } from './CollateralStudio';
import { SocialMediaHub } from './SocialMediaHub';
import { AiContentStudio } from './AiContentStudio';
import { tenantFetch, useTenantRecords } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const HUB_TABS = [
  { id: 'campaigns', label: '4.1 Campaigns', to: '/dashboard/marketing-tools', icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: 'email', label: '4.2 Email Engine', to: '/dashboard/marketing-tools/email', icon: <Mail className="w-3.5 h-3.5" /> },
  { id: 'collateral', label: '4.3 E-Brochures & E-Flyers', to: '/dashboard/marketing-tools/collateral', icon: <FileImage className="w-3.5 h-3.5" /> },
  { id: 'social', label: '4.4 Social Media Management', to: '/dashboard/marketing-tools/social', icon: <Share2 className="w-3.5 h-3.5" /> },
  { id: 'ai-studio', label: '4.5 AI Content Studio', to: '/dashboard/marketing-tools/ai-studio', icon: <Wand2 className="w-3.5 h-3.5" /> }
];

const inputCls =
  'w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

/* ----------------------- 4.2 EMAIL MARKETING ENGINE ----------------------- */
const EmailMarketingSection: React.FC = () => {
  const { company } = useAuth();
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('email_campaign');

  const [subject, setSubject] = useState('');
  const [recipients, setRecipients] = useState('');
  const [body, setBody] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const r = await tenantFetch('/email-campaigns/send', {
      method: 'POST',
      body: { subject, recipients, body, ctaText, ctaUrl }
    });
    setSending(false);
    if (r.ok) {
      toast.success(r.data.message || 'Email campaign sent!');
      setSubject('');
      setRecipients('');
      setBody('');
      setCtaText('');
      setCtaUrl('');
      await reload();
    } else {
      toast.error(r.data.message || 'Failed to send email campaign.');
    }
  };

  const handleSaveDraft = async () => {
    if (!subject.trim()) return toast.error('Enter an email subject first.');
    const r = await tenantFetch('/records/email_campaign', {
      method: 'POST',
      body: {
        name: subject.trim(),
        subject: subject.trim(),
        body: body.trim(),
        ctaText: ctaText.trim(),
        ctaUrl: ctaUrl.trim(),
        recipients: recipients
          .split(/[\n,;]+/)
          .map((s) => s.trim())
          .filter(Boolean),
        status: 'Draft'
      }
    });
    if (r.ok) {
      toast.success('Email draft saved.');
      await reload();
    } else {
      toast.error(r.data.message || 'Could not save draft.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this email campaign record?')) return;
    const r = await tenantFetch(`/records/email_campaign/${id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('Deleted.');
      await reload();
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Composer */}
        <form onSubmit={handleSend} className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3.5">
          <div>
            <h2 className="text-lg font-black font-display text-pryce-navy">Compose HTML Email Campaign</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Delivers branded HTML emails directly through your connected Postmark SMTP server.
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Subject Line *</label>
            <input
              required
              placeholder="e.g. Exclusive 20% Launch Offer from Flycoded Tech"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              Recipient Emails * <span className="font-normal text-slate-400">(comma or newline separated, up to 50)</span>
            </label>
            <textarea
              required
              rows={2}
              placeholder="client1@company.com, client2@company.com"
              value={recipients}
              onChange={(e) => setRecipients(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Message Body *</label>
            <textarea
              required
              rows={5}
              placeholder="Write your promotional offer, product update, or newsletter..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">CTA Button Text (Optional)</label>
              <input
                placeholder="e.g. Claim Offer Now"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">CTA Link URL (Optional)</label>
              <input
                placeholder="https://yourwebsite.com/offer"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleSaveDraft}
              className="px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Save Draft
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full shadow-sm disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : 'Send Campaign Now'}</span>
            </button>
          </div>
        </form>

        {/* Live Branded Email Preview */}
        <div className="bg-slate-50 rounded-3xl border border-slate-200/70 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Live HTML Email Preview</div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex-1">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-5 text-white">
              <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                {company?.companyName || 'Your Company'}
              </div>
              <div className="text-lg font-black font-display mt-1">
                {subject || 'Your email subject preview appears here'}
              </div>
            </div>
            <div className="p-6 text-sm text-slate-600 whitespace-pre-line leading-relaxed min-h-[160px]">
              {body || 'Start typing your message on the left to preview the branded HTML email your prospects will receive.'}
              {ctaText && (
                <div className="mt-5">
                  <span className="inline-block bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">
                    {ctaText}
                  </span>
                </div>
              )}
            </div>
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 text-[10px] text-slate-400">
              Sent by {company?.companyName} via Pryce Marketing Hub
            </div>
          </div>
        </div>
      </div>

      {/* History */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black font-display text-pryce-navy">Email Campaign History</h3>
        {loading ? (
          <div className="h-20 bg-slate-50 rounded-2xl animate-pulse" />
        ) : records.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">No email campaigns sent or drafted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[560px] text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Recipients</th>
                  <th className="py-2.5 px-3">Delivered</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-[#eef4ff]/60">
                    <td className="py-3 px-3 font-bold text-slate-800">{r.data.subject}</td>
                    <td className="py-3 px-3 text-slate-600">
                      {r.data.recipientCount ?? (Array.isArray(r.data.recipients) ? r.data.recipients.length : 0)}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{r.data.sentCount ?? 0}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          r.data.status === 'Sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : r.data.status === 'Failed'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {r.data.status || 'Draft'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ----------------------- MAIN MARKETING HUB WRAPPER ----------------------- */
export const MarketingHubTabs: React.FC<{
  sub?: string;
  marketers: string[];
  searchQuery?: string;
}> = ({ sub, marketers, searchQuery }) => {
  const active = sub && ['email', 'collateral', 'social', 'ai-studio'].includes(sub) ? sub : 'campaigns';

  return (
    <div className="space-y-5">
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {HUB_TABS.map((t) => (
          <Link
            key={t.id}
            to={t.to}
            className={`shrink-0 inline-flex items-center space-x-1.5 px-4 py-2 rounded-full text-xs font-bold transition-colors ${
              active === t.id
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-blue-50'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </Link>
        ))}
      </div>

      {active === 'campaigns' && <CampaignHub marketers={marketers} searchQuery={searchQuery} />}
      {active === 'email' && <EmailMarketingSection />}
      {active === 'collateral' && <CollateralStudio />}
      {active === 'social' && <SocialMediaHub />}
      {active === 'ai-studio' && <AiContentStudio />}
    </div>
  );
};
