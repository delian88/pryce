import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Megaphone,
  Mail,
  FileImage,
  Share2,
  Send,
  Printer,
  Copy,
  Trash2,
  Plus,
  Wand2,
  Calendar
} from 'lucide-react';
import { CampaignHub } from './CampaignHub';
import { tenantFetch, useTenantRecords } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const HUB_TABS = [
  { id: 'campaigns', label: '4.1 Campaigns', to: '/dashboard/marketing-tools', icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: 'email', label: '4.2 Email Engine', to: '/dashboard/marketing-tools/email', icon: <Mail className="w-3.5 h-3.5" /> },
  { id: 'collateral', label: '4.3 E-Brochures & E-Flyers', to: '/dashboard/marketing-tools/collateral', icon: <FileImage className="w-3.5 h-3.5" /> },
  { id: 'social', label: '4.4 AI Social & Digital', to: '/dashboard/marketing-tools/social', icon: <Share2 className="w-3.5 h-3.5" /> }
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

/* ----------------------- 4.3 E-BROCHURE & E-FLYER STUDIO ----------------------- */
const CollateralStudioSection: React.FC = () => {
  const { company } = useAuth();
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('collateral');

  const [type, setType] = useState<'E-Flyer' | 'E-Brochure'>('E-Flyer');
  const [title, setTitle] = useState('');
  const [badge, setBadge] = useState('LIMITED OFFER');
  const [headline, setHeadline] = useState('');
  const [highlights, setHighlights] = useState('');
  const [ctaText, setCtaText] = useState('Order Today');
  const [contactLine, setContactLine] = useState(company?.phone || company?.email || '');
  const [accent, setAccent] = useState('#2563eb');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = await tenantFetch('/records/collateral', {
      method: 'POST',
      body: {
        type,
        title: title.trim(),
        badge: badge.trim(),
        headline: headline.trim(),
        highlights: highlights.trim(),
        ctaText: ctaText.trim(),
        contactLine: contactLine.trim(),
        accent
      }
    });
    setSaving(false);
    if (r.ok) {
      toast.success(`${type} saved to your collateral library.`);
      await reload();
    } else {
      toast.error(r.data.message || 'Unable to save collateral.');
    }
  };

  const loadAsset = (d: Record<string, any>) => {
    setType(d.type === 'E-Brochure' ? 'E-Brochure' : 'E-Flyer');
    setTitle(String(d.title || ''));
    setBadge(String(d.badge || ''));
    setHeadline(String(d.headline || ''));
    setHighlights(String(d.highlights || ''));
    setCtaText(String(d.ctaText || ''));
    setContactLine(String(d.contactLine || ''));
    setAccent(String(d.accent || '#2563eb'));
    toast.info('Loaded into preview studio.');
  };

  const bulletList = highlights
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleSave} className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3.5">
          <div>
            <h2 className="text-lg font-black font-display text-pryce-navy">E-Brochure &amp; E-Flyer Studio</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Design shareable digital flyers and brochures for WhatsApp, email, and field marketers.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Format</label>
              <select value={type} onChange={(e) => setType(e.target.value as any)} className={inputCls}>
                <option value="E-Flyer">E-Flyer</option>
                <option value="E-Brochure">E-Brochure</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Brand Accent Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="w-10 h-9 rounded-lg border border-slate-200" />
                <input value={accent} onChange={(e) => setAccent(e.target.value)} className={inputCls} />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Asset Title *</label>
              <input required placeholder="e.g. Festive Promo Flyer" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Offer Badge</label>
              <input placeholder="e.g. 25% OFF THIS WEEK" value={badge} onChange={(e) => setBadge(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Main Headline</label>
            <input placeholder="e.g. Upgrade Your Business Operations in 48 Hours" value={headline} onChange={(e) => setHeadline(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Key Benefits / Features (one per line)</label>
            <textarea rows={4} placeholder={"Free nationwide delivery\n24/7 customer support\nFlexible installment plans"} value={highlights} onChange={(e) => setHighlights(e.target.value)} className={inputCls} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Call-to-Action</label>
              <input value={ctaText} onChange={(e) => setCtaText(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Contact / WhatsApp Line</label>
              <input value={contactLine} onChange={(e) => setContactLine(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-5 py-2.5 rounded-full"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : `Save ${type}`}</span>
            </button>
          </div>
        </form>

        {/* Live Visual Flyer / Brochure Card */}
        <div className="bg-slate-50 rounded-3xl border border-slate-200/70 p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Live {type} Preview</div>
          <div
            className="rounded-3xl p-7 text-white shadow-xl flex flex-col justify-between min-h-[360px]"
            style={{ background: `linear-gradient(145deg, ${accent}, #0f172a)` }}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-widest opacity-85">
                  {company?.companyName || 'Your Brand'}
                </span>
                {badge && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs">
                    {badge}
                  </span>
                )}
              </div>
              <h3 className="text-2xl sm:text-3xl font-black font-display leading-tight">
                {headline || title || 'Your Campaign Headline Goes Here'}
              </h3>
              {bulletList.length > 0 && (
                <ul className="space-y-2 pt-2 text-sm text-white/90">
                  {bulletList.map((b, idx) => (
                    <li key={idx} className="flex items-start space-x-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-white mt-2 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-6 mt-6 border-t border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="inline-block bg-white text-slate-900 font-black text-xs px-5 py-2.5 rounded-full text-center">
                {ctaText || 'Contact Us Today'}
              </span>
              <span className="text-xs font-semibold text-white/85">{contactLine}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Library */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black font-display text-pryce-navy">Saved E-Brochures &amp; E-Flyers</h3>
        {loading ? (
          <div className="h-20 bg-slate-50 rounded-2xl animate-pulse" />
        ) : records.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No saved flyers or brochures yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {records.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8]">
                    {r.data.type || 'E-Flyer'}
                  </span>
                  <div className="font-bold text-sm text-pryce-navy mt-1.5">{r.data.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{r.data.headline}</div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => loadAsset(r.data)}
                    className="text-xs font-bold text-[#2563eb] hover:underline"
                  >
                    Open in Studio
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await tenantFetch(`/records/collateral/${r.id}`, { method: 'DELETE' });
                      toast.success('Deleted.');
                      await reload();
                    }}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ----------------------- 4.4 AI SOCIAL & DIGITAL PLANNER ----------------------- */
const AiSocialPlannerSection: React.FC = () => {
  const { company } = useAuth();
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('social_post');

  const [platform, setPlatform] = useState('Instagram');
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('Persuasive & Bold');
  const [caption, setCaption] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState('Scheduled');
  const [saving, setSaving] = useState(false);

  const generateCopy = () => {
    const brand = company?.companyName || 'Our Brand';
    const subject = topic.trim() || 'our latest product & offer';
    const hooks: Record<string, string> = {
      'Persuasive & Bold': `Ready to transform how you experience ${subject}? 🚀`,
      'Friendly & Warm': `Good news! We built ${subject} with you in mind 💙`,
      'Executive & B2B': `Driving measurable results with ${subject} at ${brand}.`
    };
    const body = `${hooks[tone] || hooks['Persuasive & Bold']}\n\nAt ${brand}, we deliver reliable quality, fast turnaround, and dedicated support tailored for our customers.\n\n👉 Send us a message today or click the link in bio to get started.\n\n#${brand.replace(/[^a-zA-Z0-9]/g, '')} #MarketingGrowth #${platform.replace(/[^a-zA-Z0-9]/g, '')} #Pryce`;
    setCaption(body);
    toast.success('AI campaign caption drafted!');
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const r = await tenantFetch('/records/social_post', {
      method: 'POST',
      body: { platform, topic, caption, scheduledDate, status }
    });
    setSaving(false);
    if (r.ok) {
      toast.success('Social post added to your content calendar.');
      setTopic('');
      setCaption('');
      await reload();
    } else {
      toast.error(r.data.message || 'Unable to save social post.');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSavePost} className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black font-display text-pryce-navy">AI Digital &amp; Social Media Planner</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate on-brand captions and schedule posts across all connected social channels.
            </p>
          </div>
          <button
            type="button"
            onClick={generateCopy}
            className="inline-flex items-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs px-4 py-2 rounded-full"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Generate AI Caption</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Platform</label>
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={inputCls}>
              {['Instagram', 'Facebook', 'LinkedIn', 'X (Twitter)', 'TikTok', 'WhatsApp Business'].map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Product / Promo Topic</label>
            <input
              placeholder="e.g. Weekend 15% discount on wholesale orders"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Brand Tone</label>
            <select value={tone} onChange={(e) => setTone(e.target.value)} className={inputCls}>
              <option>Persuasive &amp; Bold</option>
              <option>Friendly &amp; Warm</option>
              <option>Executive &amp; B2B</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Post Caption &amp; Hashtags *</label>
          <textarea
            required
            rows={4}
            placeholder="Write your caption or click 'Generate AI Caption' above..."
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Schedule Date</label>
            <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
              <option>Draft</option>
              <option>Scheduled</option>
              <option>Published</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            {caption && (
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(caption);
                  toast.success('Caption copied!');
                }}
                className="inline-flex items-center space-x-1 px-3.5 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-5 py-2.5 rounded-full"
            >
              {saving ? 'Saving...' : 'Schedule Post'}
            </button>
          </div>
        </div>
      </form>

      {/* Content Calendar */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black font-display text-pryce-navy">Social Content Calendar</h3>
        {loading ? (
          <div className="h-20 bg-slate-50 rounded-2xl animate-pulse" />
        ) : records.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No social media posts scheduled yet.</p>
        ) : (
          <div className="space-y-3">
            {records.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8]">{r.data.platform}</span>
                    <span className="inline-flex items-center space-x-1 text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{r.data.scheduledDate || '—'}</span>
                    </span>
                    <span className="font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                      {r.data.status || 'Scheduled'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 whitespace-pre-line">{r.data.caption}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(String(r.data.caption || ''));
                      toast.success('Copied to clipboard.');
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563eb] hover:bg-blue-50"
                    title="Copy caption"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await tenantFetch(`/records/social_post/${r.id}`, { method: 'DELETE' });
                      toast.success('Post deleted.');
                      await reload();
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete post"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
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
  const active = sub && ['email', 'collateral', 'social'].includes(sub) ? sub : 'campaigns';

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
      {active === 'collateral' && <CollateralStudioSection />}
      {active === 'social' && <AiSocialPlannerSection />}
    </div>
  );
};
