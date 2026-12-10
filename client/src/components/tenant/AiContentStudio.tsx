import React, { useState } from 'react';
import {
  Wand2,
  Share2,
  MessageSquare,
  PenTool,
  Hash,
  ShoppingBag,
  FileText,
  Mail,
  Megaphone,
  RefreshCw,
  CheckCheck,
  Sliders,
  Languages,
  Image as ImageIcon,
  Video,
  Repeat,
  ShieldCheck,
  Copy,
  Save,
  Download,
  Trash2,
  Send,
  Loader2
} from 'lucide-react';
import { tenantFetch, useTenantRecords } from '../../lib/tenantApi';
import { useToast } from '../../context/ToastContext';

interface AiToolDef {
  id: string;
  label: string;
  group: 'Create' | 'Sales & Email' | 'Refine & Translate' | 'Visual & Video';
  placeholder: string;
  icon: React.ReactNode;
  isImage?: boolean;
}

const AI_TOOLS: AiToolDef[] = [
  { id: 'social-post', label: 'Social Media Post', group: 'Create', placeholder: 'Describe your topic, offer, or announcement...', icon: <Share2 className="w-3.5 h-3.5" /> },
  { id: 'caption', label: 'Caption Generator', group: 'Create', placeholder: 'Describe your photo/video or product highlight...', icon: <MessageSquare className="w-3.5 h-3.5" /> },
  { id: 'copywriter', label: 'Marketing Copywriter', group: 'Create', placeholder: 'Describe your product, offer, and unique value...', icon: <PenTool className="w-3.5 h-3.5" /> },
  { id: 'hashtags', label: 'Hashtag Generator', group: 'Create', placeholder: 'Enter your topic, industry, or campaign theme...', icon: <Hash className="w-3.5 h-3.5" /> },
  { id: 'product-description', label: 'Product Description', group: 'Sales & Email', placeholder: 'Enter product name, key features, and price/benefits...', icon: <ShoppingBag className="w-3.5 h-3.5" /> },
  { id: 'blog', label: 'Blog / Article Writer', group: 'Sales & Email', placeholder: 'Enter blog title, keywords, and key points to cover...', icon: <FileText className="w-3.5 h-3.5" /> },
  { id: 'email', label: 'Email Marketing Content', group: 'Sales & Email', placeholder: 'Describe the email goal (launch, promo, follow-up, newsletter)...', icon: <Mail className="w-3.5 h-3.5" /> },
  { id: 'ad-copy', label: 'Advertising Copy', group: 'Sales & Email', placeholder: 'Describe the product, offer, and target customer for your ad...', icon: <Megaphone className="w-3.5 h-3.5" /> },
  { id: 'rewrite', label: 'Content Rewriting', group: 'Refine & Translate', placeholder: 'Paste existing text to rewrite for stronger impact...', icon: <RefreshCw className="w-3.5 h-3.5" /> },
  { id: 'grammar', label: 'Grammar & Spelling', group: 'Refine & Translate', placeholder: 'Paste text to proofread and polish grammar & spelling...', icon: <CheckCheck className="w-3.5 h-3.5" /> },
  { id: 'tone', label: 'Tone Adjustment', group: 'Refine & Translate', placeholder: 'Paste text and choose your target tone below...', icon: <Sliders className="w-3.5 h-3.5" /> },
  { id: 'translation', label: 'Content Translation', group: 'Refine & Translate', placeholder: 'Paste marketing text to translate into another language...', icon: <Languages className="w-3.5 h-3.5" /> },
  { id: 'repurpose', label: 'Content Repurposing', group: 'Refine & Translate', placeholder: 'Paste a blog post, email, or script to transform into another format...', icon: <Repeat className="w-3.5 h-3.5" /> },
  { id: 'video-script', label: 'Video Script Generator', group: 'Visual & Video', placeholder: 'Describe your video idea, product demo, or promo offer...', icon: <Video className="w-3.5 h-3.5" /> },
  { id: 'image', label: 'AI Image Generation', group: 'Visual & Video', placeholder: 'Describe the marketing visual, product scene, colors, and style...', icon: <ImageIcon className="w-3.5 h-3.5" />, isImage: true }
];

const PLATFORMS = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'X (Twitter)', 'YouTube', 'WhatsApp Business'];
const TONES = [
  'Professional & Persuasive',
  'Friendly & Conversational',
  'Bold & Energetic',
  'Luxury & Editorial',
  'Urgent & Promo-Focused',
  'Empathetic & Helpful',
  'Executive B2B'
];
const LANGUAGES = [
  'French',
  'Spanish',
  'Yoruba',
  'Igbo',
  'Hausa',
  'Swahili',
  'Arabic',
  'Portuguese',
  'German',
  'Chinese (Simplified)',
  'English'
];
const REPURPOSE_FORMATS = [
  'LinkedIn Thought-Leadership Post',
  'Instagram Carousel Slides (5 Slides)',
  'X (Twitter) Thread (5 Tweets)',
  'WhatsApp Broadcast Message',
  '30-Second TikTok / Reels Script',
  'Email Newsletter Summary'
];
const IMAGE_SIZES = [
  { label: 'Square (1024×1024)', w: 1024, h: 1024 },
  { label: 'Flyer Portrait (896×1120)', w: 896, h: 1120 },
  { label: 'Landscape Banner (1280×720)', w: 1280, h: 720 },
  { label: 'Story / Reels (720×1280)', w: 720, h: 1280 }
];

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

export const AiContentStudio: React.FC = () => {
  const toast = useToast();
  const { records, loading, reload } = useTenantRecords('ai_content');

  const [toolId, setToolId] = useState<string>('social-post');
  const [prompt, setPrompt] = useState('');
  const [platform, setPlatform] = useState('Instagram');
  const [tone, setTone] = useState('Professional & Persuasive');
  const [audience, setAudience] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('French');
  const [repurposeFormat, setRepurposeFormat] = useState(REPURPOSE_FORMATS[0]);
  const [preserveBrandVoice, setPreserveBrandVoice] = useState(true);
  const [imageSizeIdx, setImageSizeIdx] = useState(0);
  const [imageModel, setImageModel] = useState<'flux' | 'turbo'>('flux');

  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const activeTool = AI_TOOLS.find((t) => t.id === toolId) || AI_TOOLS[0];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return toast.error('Enter a topic, product, or draft text first.');
    setGenerating(true);

    if (activeTool.isImage) {
      const sz = IMAGE_SIZES[imageSizeIdx];
      const r = await tenantFetch<{ imageUrl?: string; requiresApiKey?: boolean }>('/ai/image', {
        method: 'POST',
        body: { prompt: prompt.trim(), width: sz.w, height: sz.h, model: imageModel }
      });
      setGenerating(false);
      if (r.ok && r.data.imageUrl) {
        setImageUrl(r.data.imageUrl);
        setOutput(prompt.trim());
        toast.success('AI image generated via Pollinations AI!');
      } else {
        toast.error(r.data.message || 'Image generation failed.');
      }
      return;
    }

    const r = await tenantFetch<{ output?: string }>('/ai/generate', {
      method: 'POST',
      body: {
        tool: toolId,
        prompt: prompt.trim(),
        platform,
        tone,
        audience,
        targetLanguage,
        repurposeFormat,
        preserveBrandVoice
      }
    });
    setGenerating(false);
    if (r.ok && r.data.output) {
      setOutput(r.data.output);
      setImageUrl('');
      toast.success(`${activeTool.label} generated via Pollinations AI!`);
    } else {
      toast.error(r.data.message || 'AI generation failed.');
    }
  };

  const handleEnhanceImagePrompt = async () => {
    if (!prompt.trim()) return toast.error('Type a short image idea first.');
    setGenerating(true);
    const r = await tenantFetch<{ output?: string }>('/ai/generate', {
      method: 'POST',
      body: { tool: 'image-prompt', prompt: prompt.trim(), preserveBrandVoice }
    });
    setGenerating(false);
    if (r.ok && r.data.output) {
      setPrompt(r.data.output);
      toast.success('Image prompt enhanced with Pollinations AI!');
    } else {
      toast.error(r.data.message || 'Could not enhance prompt.');
    }
  };

  const handleSaveToLibrary = async () => {
    if (!output.trim() && !imageUrl) return toast.error('Generate content first before saving.');
    setSaving(true);
    const r = await tenantFetch('/records/ai_content', {
      method: 'POST',
      body: {
        tool: activeTool.label,
        toolId,
        platform,
        tone,
        prompt: prompt.trim(),
        output: output.trim() || prompt.trim(),
        imageUrl: imageUrl || ''
      }
    });
    setSaving(false);
    if (r.ok) {
      toast.success('Saved to your AI Content Library.');
      await reload();
    } else {
      toast.error(r.data.message || 'Unable to save.');
    }
  };

  const handleSendToSocialQueue = async () => {
    if (!output.trim()) return toast.error('Generate copy first.');
    const r = await tenantFetch('/records/social_post', {
      method: 'POST',
      body: {
        platform,
        topic: `${activeTool.label} (Pollinations AI)`,
        caption: output.trim(),
        scheduledDate: new Date().toISOString().slice(0, 10),
        scheduledTime: '10:00',
        status: 'Pending Approval',
        media: imageUrl ? [{ id: `ai_${Date.now()}`, type: 'image', src: imageUrl, caption: 'AI Generated' }] : []
      }
    });
    if (r.ok) {
      toast.success('Sent to Social Media Management queue (Pending Approval)!');
    } else {
      toast.error(r.data.message || 'Could not send to Social queue.');
    }
  };

  const groups: AiToolDef['group'][] = ['Create', 'Sales & Email', 'Refine & Translate', 'Visual & Video'];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT: 15+ AI Tools Directory (4 cols) */}
        <div className="xl:col-span-4 bg-white rounded-3xl border border-slate-200/70 shadow-soft p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black font-display text-pryce-navy">AI Content Studio</h2>
              <p className="text-[11px] text-slate-500">Powered by Pollinations AI</p>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-[#1d4ed8]">16 Tools</span>
          </div>

          <div className="space-y-3.5">
            {groups.map((grp) => (
              <div key={grp} className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">{grp}</div>
                <div className="grid grid-cols-2 xl:grid-cols-1 gap-1">
                  {AI_TOOLS.filter((t) => t.group === grp).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setToolId(t.id)}
                      className={`w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-bold text-left transition-all ${
                        toolId === t.id
                          ? 'bg-[#2563eb] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-blue-50 hover:text-[#1d4ed8]'
                      }`}
                    >
                      {t.icon}
                      <span className="truncate">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: Prompt Controls & Output Canvas (8 cols) */}
        <div className="xl:col-span-8 space-y-5">
          <form onSubmit={handleGenerate} className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#2563eb] flex items-center justify-center">
                  {activeTool.icon}
                </span>
                <div>
                  <h3 className="text-base font-black font-display text-pryce-navy">{activeTool.label}</h3>
                  <p className="text-[11px] text-slate-500">
                    {activeTool.isImage
                      ? 'Generate campaign visuals via Pollinations AI Image Engine'
                      : 'Generate ready-to-publish marketing copy via Pollinations AI'}
                  </p>
                </div>
              </div>

              {/* Brand Voice Preservation Toggle */}
              <label className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preserveBrandVoice}
                  onChange={(e) => setPreserveBrandVoice(e.target.checked)}
                />
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Preserve Brand Voice</span>
              </label>
            </div>

            {/* Context Options */}
            {activeTool.isImage ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Image Dimensions</label>
                  <select value={imageSizeIdx} onChange={(e) => setImageSizeIdx(Number(e.target.value))} className={inputCls}>
                    {IMAGE_SIZES.map((s, idx) => (
                      <option key={s.label} value={idx}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Pollinations Image Model</label>
                  <select value={imageModel} onChange={(e) => setImageModel(e.target.value as any)} className={inputCls}>
                    <option value="flux">Flux (High Detail &amp; Studio Quality)</option>
                    <option value="turbo">Turbo (Fast Concept Drafts)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Platform / Channel</label>
                  <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={inputCls}>
                    {PLATFORMS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Tone of Voice</label>
                  <select value={tone} onChange={(e) => setTone(e.target.value)} className={inputCls}>
                    {TONES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                {toolId === 'translation' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Target Language</label>
                    <select value={targetLanguage} onChange={(e) => setTargetLanguage(e.target.value)} className={inputCls}>
                      {LANGUAGES.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </div>
                ) : toolId === 'repurpose' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Repurpose Into</label>
                    <select value={repurposeFormat} onChange={(e) => setRepurposeFormat(e.target.value)} className={inputCls}>
                      {REPURPOSE_FORMATS.map((f) => (
                        <option key={f}>{f}</option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Target Audience (Optional)</label>
                    <input
                      placeholder="e.g. Lagos SME founders"
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {['rewrite', 'grammar', 'tone', 'translation', 'repurpose'].includes(toolId)
                  ? 'Paste Your Existing Content *'
                  : 'Prompt / Topic / Brief *'}
              </label>
              <textarea
                required
                rows={4}
                placeholder={activeTool.placeholder}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {activeTool.isImage && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={handleEnhanceImagePrompt}
                  className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs disabled:opacity-50"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Enhance Prompt with AI</span>
                </button>
              )}
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-sm disabled:opacity-50"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                <span>{generating ? 'Generating with Pollinations AI...' : `Generate ${activeTool.label}`}</span>
              </button>
            </div>
          </form>

          {/* Generated Result Canvas */}
          {(output || imageUrl) && (
            <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Generated Output · Pollinations AI
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {output && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(output);
                        toast.success('Copied to clipboard!');
                      }}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                  )}
                  {imageUrl && (
                    <a
                      href={imageUrl}
                      download={`pryce-ai-image-${Date.now()}.png`}
                      className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Image</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleSendToSocialQueue}
                    className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] text-xs font-bold"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send to Social Queue</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveToLibrary}
                    className="inline-flex items-center space-x-1 px-3.5 py-1.5 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : 'Save to Library'}</span>
                  </button>
                </div>
              </div>

              {imageUrl && (
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 flex justify-center">
                  <img src={imageUrl} alt="Pollinations AI generated" className="max-h-[420px] object-contain" />
                </div>
              )}

              {output && (
                <textarea
                  rows={10}
                  value={output}
                  onChange={(e) => setOutput(e.target.value)}
                  className="w-full p-4 text-sm text-slate-800 bg-slate-50/70 border border-slate-200 rounded-2xl focus:outline-none focus:border-[#2563eb] leading-relaxed"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Saved AI Content Library */}
      <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-black font-display text-pryce-navy">Saved AI Content Library</h3>
        {loading ? (
          <div className="h-20 bg-slate-50 rounded-2xl animate-pulse" />
        ) : records.length === 0 ? (
          <p className="text-xs text-slate-400 py-3">No saved AI content yet. Generate copy or visuals above and click Save to Library.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {records.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8]">
                      {r.data.tool}
                    </span>
                    <span className="text-[10px] text-slate-400">{new Date(r.createdAt).toLocaleDateString()}</span>
                  </div>
                  {r.data.imageUrl && (
                    <img src={r.data.imageUrl} alt="" className="w-full h-32 object-cover rounded-xl border border-slate-100" />
                  )}
                  <p className="text-xs text-slate-700 line-clamp-4 whitespace-pre-line">{r.data.output}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setOutput(String(r.data.output || ''));
                        setImageUrl(String(r.data.imageUrl || ''));
                        setPrompt(String(r.data.prompt || ''));
                        if (r.data.toolId) setToolId(String(r.data.toolId));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="font-bold text-[#2563eb] hover:underline"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(String(r.data.output || ''));
                        toast.success('Copied!');
                      }}
                      className="font-semibold text-slate-500 hover:text-pryce-navy"
                    >
                      Copy
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await tenantFetch(`/records/ai_content/${r.id}`, { method: 'DELETE' });
                      toast.success('Deleted.');
                      await reload();
                    }}
                    className="text-rose-600 hover:underline font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
