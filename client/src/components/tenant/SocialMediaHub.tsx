import React, { useMemo, useState } from 'react';
import {
  Share2,
  Plus,
  Calendar,
  Image as ImageIcon,
  Video,
  CheckCircle2,
  XCircle,
  Send,
  MessageSquare,
  BarChart3,
  Users,
  TrendingUp,
  Heart,
  Eye,
  Trash2,
  Pencil,
  Wand2,
  Link2,
  X
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const PLATFORMS = ['Facebook', 'Instagram', 'LinkedIn', 'TikTok', 'X (Twitter)', 'YouTube'] as const;
type Platform = (typeof PLATFORMS)[number];

type PostStatus = 'Draft' | 'Pending Approval' | 'Scheduled' | 'Published' | 'Changes Requested';
const POST_STATUSES: PostStatus[] = ['Draft', 'Pending Approval', 'Scheduled', 'Published', 'Changes Requested'];

type SubView = 'composer' | 'accounts' | 'inbox' | 'analytics';

interface MediaItem {
  id: string;
  type: 'image' | 'video';
  src: string;
  caption: string;
}

const PLATFORM_BADGE: Record<string, string> = {
  Facebook: 'bg-blue-600 text-white',
  Instagram: 'bg-gradient-to-r from-pink-500 to-amber-500 text-white',
  LinkedIn: 'bg-sky-700 text-white',
  TikTok: 'bg-slate-900 text-white',
  'X (Twitter)': 'bg-neutral-800 text-white',
  YouTube: 'bg-red-600 text-white'
};

const POST_STATUS_BADGE: Record<PostStatus, string> = {
  Draft: 'bg-slate-100 text-slate-700',
  'Pending Approval': 'bg-amber-50 text-amber-700 border border-amber-200',
  Scheduled: 'bg-blue-50 text-[#1d4ed8] border border-blue-200',
  Published: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  'Changes Requested': 'bg-rose-50 text-rose-700 border border-rose-200'
};

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

function compressImage(file: File, maxDim = 900, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read error'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const SocialMediaHub: React.FC = () => {
  const { company, employee } = useAuth();
  const toast = useToast();
  const actorEmail = employee?.email || company?.email || 'Owner';

  const accounts = useTenantRecords('social');
  const posts = useTenantRecords('social_post');
  const inbox = useTenantRecords('social_inbox');

  const [view, setView] = useState<SubView>('composer');
  const [postFilter, setPostFilter] = useState<'All' | PostStatus>('All');
  const [inboxFilter, setInboxFilter] = useState<'All' | 'Unread' | 'Replied' | 'Resolved'>('All');

  // Account Modal
  const [showAcctModal, setShowAcctModal] = useState(false);
  const [editingAcctId, setEditingAcctId] = useState<string | null>(null);
  const [acctForm, setAcctForm] = useState({
    platform: 'Instagram' as Platform,
    accountName: '',
    handle: '',
    followers: '0',
    previousFollowers: '0',
    engagement: '0',
    status: 'Connected'
  });

  // Post Composer State
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [postPlatform, setPostPlatform] = useState<Platform>('Instagram');
  const [postTopic, setPostTopic] = useState('');
  const [postCaption, setPostCaption] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [scheduledTime, setScheduledTime] = useState('10:00');
  const [postStatus, setPostStatus] = useState<PostStatus>('Pending Approval');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [savingPost, setSavingPost] = useState(false);

  // Metrics Modal for Post Performance
  const [metricsRow, setMetricsRow] = useState<TenantRecordRow | null>(null);
  const [metricsForm, setMetricsForm] = useState({ reach: '0', likes: '0', comments: '0', shares: '0', views: '0' });

  // Inbox Modal + Reply state
  const [showInboxModal, setShowInboxModal] = useState(false);
  const [inboxForm, setInboxForm] = useState({
    platform: 'Instagram' as Platform,
    accountHandle: '',
    type: 'Comment',
    author: '',
    message: ''
  });
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Aggregated Dashboard Metrics
  const stats = useMemo(() => {
    const totalFollowers = accounts.records.reduce((s, r) => s + num(r.data.followers), 0);
    const prevFollowers = accounts.records.reduce((s, r) => s + num(r.data.previousFollowers || r.data.followers), 0);
    const followerDelta = totalFollowers - prevFollowers;
    const growthPct = prevFollowers > 0 ? (followerDelta / prevFollowers) * 100 : 0;
    const engVals = accounts.records.map((r) => num(r.data.engagement)).filter((v) => v > 0);
    const avgEngagement = engVals.length ? engVals.reduce((a, b) => a + b, 0) / engVals.length : 0;
    const connectedCount = accounts.records.filter((r) => (r.data.status || 'Connected') === 'Connected').length;
    const pendingApproval = posts.records.filter((p) => p.data.status === 'Pending Approval').length;
    const publishedCount = posts.records.filter((p) => p.data.status === 'Published').length;
    const unreadInbox = inbox.records.filter((m) => (m.data.status || 'Unread') === 'Unread').length;
    const totalReach = posts.records.reduce((s, p) => s + num(p.data.reach), 0);
    const totalInteractions = posts.records.reduce(
      (s, p) => s + num(p.data.likes) + num(p.data.comments) + num(p.data.shares),
      0
    );
    return {
      totalFollowers,
      followerDelta,
      growthPct,
      avgEngagement,
      connectedCount,
      pendingApproval,
      publishedCount,
      unreadInbox,
      totalReach,
      totalInteractions
    };
  }, [accounts.records, posts.records, inbox.records]);

  /* ---------------- Accounts CRUD ---------------- */
  const openCreateAccount = () => {
    setEditingAcctId(null);
    setAcctForm({
      platform: 'Instagram',
      accountName: '',
      handle: '',
      followers: '0',
      previousFollowers: '0',
      engagement: '0',
      status: 'Connected'
    });
    setShowAcctModal(true);
  };

  const openEditAccount = (row: TenantRecordRow) => {
    setEditingAcctId(row.id);
    setAcctForm({
      platform: (PLATFORMS.includes(row.data.platform) ? row.data.platform : 'Instagram') as Platform,
      accountName: String(row.data.accountName || ''),
      handle: String(row.data.handle || ''),
      followers: String(row.data.followers ?? '0'),
      previousFollowers: String(row.data.previousFollowers ?? row.data.followers ?? '0'),
      engagement: String(row.data.engagement ?? '0'),
      status: String(row.data.status || 'Connected')
    });
    setShowAcctModal(true);
  };

  const saveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      platform: acctForm.platform,
      accountName: acctForm.accountName.trim() || `${acctForm.platform} Page`,
      handle: acctForm.handle.trim(),
      followers: num(acctForm.followers),
      previousFollowers: num(acctForm.previousFollowers || acctForm.followers),
      engagement: num(acctForm.engagement),
      status: acctForm.status
    };
    const r = await tenantFetch(editingAcctId ? `/records/social/${editingAcctId}` : '/records/social', {
      method: editingAcctId ? 'PUT' : 'POST',
      body: payload
    });
    if (r.ok) {
      toast.success(editingAcctId ? 'Social account updated.' : `${acctForm.platform} account connected!`);
      setShowAcctModal(false);
      await accounts.reload();
    } else {
      toast.error(r.data.message || 'Unable to save account.');
    }
  };

  /* ---------------- Post Composer & Media Uploads ---------------- */
  const handleUploadImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (!files.length) return;
    try {
      const added: MediaItem[] = [];
      for (const f of files) {
        if (!f.type.startsWith('image/')) continue;
        const src = await compressImage(f, 850, 0.8);
        added.push({ id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`, type: 'image', src, caption: f.name });
      }
      if (added.length) {
        setMedia((prev) => [...prev, ...added].slice(0, 8));
        toast.success(`Attached ${added.length} image(s).`);
      }
    } catch {
      toast.error('Could not process image upload.');
    } finally {
      e.target.value = '';
    }
  };

  const handleUploadVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 900 * 1024) {
      toast.error('For videos over 900 KB, paste a hosted video URL below (YouTube/Vimeo/MP4 link).');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setMedia((prev) => [
        ...prev,
        { id: `vid_${Date.now()}`, type: 'video', src: String(reader.result), caption: file.name }
      ]);
      toast.success('Video clip attached.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddVideoUrl = () => {
    const url = videoUrlInput.trim();
    if (!url) return;
    setMedia((prev) => [...prev, { id: `vid_${Date.now()}`, type: 'video', src: url, caption: 'Video URL' }]);
    setVideoUrlInput('');
    toast.success('Video URL attached.');
  };

  const generateAiCaption = () => {
    const brand = company?.companyName || 'Our Brand';
    const topic = postTopic.trim() || 'our latest product update';
    setPostCaption(
      `Spotlight on ${topic} at ${brand}!\n\nWe are helping customers get faster results with dedicated support and trusted quality.\n\nSend us a message or visit our link today to get started.\n\n#${brand.replace(/[^a-zA-Z0-9]/g, '')} #${postPlatform.replace(/[^a-zA-Z0-9]/g, '')} #Growth`
    );
    toast.success('On-brand caption drafted!');
  };

  const resetComposer = () => {
    setEditingPostId(null);
    setSelectedAccounts([]);
    setPostTopic('');
    setPostCaption('');
    setMedia([]);
    setPostStatus('Pending Approval');
  };

  const savePost = async (e: React.FormEvent, overrideStatus?: PostStatus) => {
    e.preventDefault();
    if (!postCaption.trim()) return toast.error('Write a post caption first.');
    setSavingPost(true);
    const finalStatus = overrideStatus || postStatus;

    // Multi-account publishing: if creating new and multiple accounts checked, create a post for each account (or 1 post for selected platform)
    const targets =
      !editingPostId && selectedAccounts.length > 0
        ? selectedAccounts.map((id) => {
            const acc = accounts.records.find((a) => a.id === id);
            return {
              platform: (acc?.data.platform || postPlatform) as Platform,
              accountHandle: acc ? `${acc.data.accountName || acc.data.platform} (${acc.data.handle || 'page'})` : ''
            };
          })
        : [{ platform: postPlatform, accountHandle: '' }];

    let okCount = 0;
    for (const t of targets) {
      const payload: Record<string, any> = {
        platform: t.platform,
        accountHandle: t.accountHandle,
        topic: postTopic.trim(),
        caption: postCaption.trim(),
        scheduledDate,
        scheduledTime,
        status: finalStatus,
        media,
        ...(finalStatus === 'Published' ? { publishedAt: new Date().toISOString(), approvedBy: actorEmail } : {})
      };
      const r = await tenantFetch(editingPostId ? `/records/social_post/${editingPostId}` : '/records/social_post', {
        method: editingPostId ? 'PUT' : 'POST',
        body: payload
      });
      if (r.ok) okCount += 1;
    }

    setSavingPost(false);
    if (okCount > 0) {
      toast.success(
        editingPostId
          ? 'Post updated.'
          : okCount > 1
          ? `Created ${okCount} cross-platform posts (${finalStatus}).`
          : `Post saved as ${finalStatus}.`
      );
      resetComposer();
      await posts.reload();
    } else {
      toast.error('Unable to save post.');
    }
  };

  const transitionPost = async (row: TenantRecordRow, nextStatus: PostStatus, note?: string) => {
    const patch: Record<string, any> = {
      ...row.data,
      status: nextStatus
    };
    if (nextStatus === 'Scheduled' || nextStatus === 'Published') {
      patch.approvedBy = actorEmail;
      patch.approvedAt = new Date().toISOString();
    }
    if (nextStatus === 'Published') patch.publishedAt = new Date().toISOString();
    if (note) patch.approvalNote = note;
    const r = await tenantFetch(`/records/social_post/${row.id}`, { method: 'PUT', body: patch });
    if (r.ok) {
      toast.success(`Post moved to ${nextStatus}.`);
      await posts.reload();
    }
  };

  const openEditPost = (row: TenantRecordRow) => {
    setEditingPostId(row.id);
    setPostPlatform((PLATFORMS.includes(row.data.platform) ? row.data.platform : 'Instagram') as Platform);
    setPostTopic(String(row.data.topic || ''));
    setPostCaption(String(row.data.caption || ''));
    setScheduledDate(String(row.data.scheduledDate || new Date().toISOString().slice(0, 10)));
    setScheduledTime(String(row.data.scheduledTime || '10:00'));
    setPostStatus((POST_STATUSES.includes(row.data.status) ? row.data.status : 'Draft') as PostStatus);
    setMedia(Array.isArray(row.data.media) ? row.data.media : []);
    setView('composer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const savePostMetrics = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metricsRow) return;
    const r = await tenantFetch(`/records/social_post/${metricsRow.id}`, {
      method: 'PUT',
      body: {
        ...metricsRow.data,
        reach: num(metricsForm.reach),
        likes: num(metricsForm.likes),
        comments: num(metricsForm.comments),
        shares: num(metricsForm.shares),
        views: num(metricsForm.views)
      }
    });
    if (r.ok) {
      toast.success('Post performance metrics updated.');
      setMetricsRow(null);
      await posts.reload();
    }
  };

  /* ---------------- Social Inbox ---------------- */
  const saveInboxItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await tenantFetch('/records/social_inbox', {
      method: 'POST',
      body: { ...inboxForm, status: 'Unread' }
    });
    if (r.ok) {
      toast.success('Message added to Social Inbox.');
      setShowInboxModal(false);
      setInboxForm({ platform: 'Instagram', accountHandle: '', type: 'Comment', author: '', message: '' });
      await inbox.reload();
    } else {
      toast.error(r.data.message || 'Unable to log inbox message.');
    }
  };

  const sendInboxReply = async (row: TenantRecordRow) => {
    const reply = (replyDrafts[row.id] || '').trim();
    if (!reply) return toast.error('Type a reply first.');
    const r = await tenantFetch(`/records/social_inbox/${row.id}`, {
      method: 'PUT',
      body: {
        ...row.data,
        reply,
        repliedBy: actorEmail,
        repliedAt: new Date().toISOString(),
        status: 'Replied'
      }
    });
    if (r.ok) {
      toast.success('Reply saved and marked as Replied.');
      setReplyDrafts((prev) => ({ ...prev, [row.id]: '' }));
      await inbox.reload();
    }
  };

  const filteredPosts = posts.records.filter((p) => postFilter === 'All' || (p.data.status || 'Draft') === postFilter);
  const filteredInbox = inbox.records.filter((m) => inboxFilter === 'All' || (m.data.status || 'Unread') === inboxFilter);

  const rankedPosts = useMemo(() => {
    return [...posts.records]
      .map((p) => {
        const reach = num(p.data.reach);
        const interactions = num(p.data.likes) + num(p.data.comments) + num(p.data.shares);
        const engRate = reach > 0 ? (interactions / reach) * 100 : 0;
        return { row: p, reach, likes: num(p.data.likes), comments: num(p.data.comments), shares: num(p.data.shares), views: num(p.data.views), interactions, engRate };
      })
      .sort((a, b) => b.interactions - a.interactions || b.reach - a.reach);
  }, [posts.records]);

  const maxReach = Math.max(1, ...rankedPosts.map((x) => x.reach));

  return (
    <div className="space-y-5">
      {/* Centralized Social Media KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Connected Accounts</span>
            <Link2 className="w-4 h-4 text-[#2563eb]" />
          </div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">
            {stats.connectedCount} <span className="text-xs font-semibold text-slate-400">/ {accounts.records.length}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Across 6 social platforms</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Followers</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">
            {stats.totalFollowers.toLocaleString()}
          </div>
          <div className={`text-[11px] font-bold mt-0.5 ${stats.followerDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {stats.followerDelta >= 0 ? '+' : ''}
            {stats.followerDelta.toLocaleString()} ({stats.growthPct >= 0 ? '+' : ''}
            {stats.growthPct.toFixed(1)}% growth)
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Engagement &amp; Posts</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black font-display text-indigo-600 mt-1">
            {stats.avgEngagement.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {stats.publishedCount} published · <strong className="text-amber-600">{stats.pendingApproval} pending approval</strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Social Inbox</span>
            <MessageSquare className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">
            {stats.unreadInbox} <span className="text-xs font-semibold text-slate-400">unread</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">{inbox.records.length} comments &amp; mentions</div>
        </div>
      </div>

      {/* Sub-Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl">
          {[
            { id: 'composer' as const, label: `Posts & Approval (${posts.records.length})`, icon: <Share2 className="w-3.5 h-3.5" /> },
            { id: 'accounts' as const, label: `Accounts (${accounts.records.length})`, icon: <Link2 className="w-3.5 h-3.5" /> },
            { id: 'inbox' as const, label: `Social Inbox (${stats.unreadInbox})`, icon: <MessageSquare className="w-3.5 h-3.5" /> },
            { id: 'analytics' as const, label: 'Analytics & Comparison', icon: <BarChart3 className="w-3.5 h-3.5" /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setView(t.id)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                view === t.id ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreateAccount}
          className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2 rounded-full shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Connect Social Account</span>
        </button>
      </div>

      {/* ==================== VIEW 1: COMPOSER, MEDIA & APPROVAL QUEUE ==================== */}
      {view === 'composer' && (
        <div className="space-y-6">
          <form onSubmit={(e) => savePost(e)} className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black font-display text-pryce-navy">
                  {editingPostId ? 'Edit Social Post' : 'Create & Schedule Multi-Platform Post'}
                </h2>
                <p className="text-xs text-slate-500">
                  Publish or submit for approval across Facebook, Instagram, LinkedIn, TikTok, X (Twitter), and YouTube.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editingPostId && (
                  <button type="button" onClick={resetComposer} className="text-xs font-bold text-slate-500 px-3 py-1.5 rounded-full hover:bg-slate-100">
                    Cancel Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={generateAiCaption}
                  className="inline-flex items-center space-x-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs px-3.5 py-2 rounded-full"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>AI Caption</span>
                </button>
              </div>
            </div>

            {/* Multi-Account Selector */}
            {!editingPostId && accounts.records.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Target Connected Accounts <span className="font-normal text-slate-400">(select multiple for cross-posting)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {accounts.records.map((acc) => {
                    const checked = selectedAccounts.includes(acc.id);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          setSelectedAccounts((prev) =>
                            checked ? prev.filter((x) => x !== acc.id) : [...prev, acc.id]
                          )
                        }
                        className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                          checked
                            ? 'bg-[#2563eb] text-white border-[#2563eb] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <span>{acc.data.platform}</span>
                        <span className="opacity-75">{acc.data.handle || acc.data.accountName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Primary Platform</label>
                <select value={postPlatform} onChange={(e) => setPostPlatform(e.target.value as Platform)} className={inputCls}>
                  {PLATFORMS.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Campaign / Post Topic</label>
                <input
                  placeholder="e.g. New product unboxing reel or Q4 promo"
                  value={postTopic}
                  onChange={(e) => setPostTopic(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Workflow Status</label>
                <select value={postStatus} onChange={(e) => setPostStatus(e.target.value as PostStatus)} className={inputCls}>
                  {POST_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Post Caption &amp; Hashtags *</label>
              <textarea
                required
                rows={4}
                placeholder="Write your social post caption, hashtags, and call-to-action..."
                value={postCaption}
                onChange={(e) => setPostCaption(e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Image & Video Uploader */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-pryce-navy">Media Attachments (Images &amp; Videos)</span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center space-x-1.5 bg-white border border-slate-200 hover:border-[#2563eb] text-xs font-bold text-[#1d4ed8] px-3 py-1.5 rounded-full">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Upload Images</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleUploadImages} />
                  </label>
                  <label className="cursor-pointer inline-flex items-center space-x-1.5 bg-white border border-slate-200 hover:border-[#2563eb] text-xs font-bold text-indigo-700 px-3 py-1.5 rounded-full">
                    <Video className="w-3.5 h-3.5" />
                    <span>Upload Short Video</span>
                    <input type="file" accept="video/*" className="hidden" onChange={handleUploadVideoFile} />
                  </label>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  placeholder="Or paste YouTube / TikTok / MP4 video link..."
                  value={videoUrlInput}
                  onChange={(e) => setVideoUrlInput(e.target.value)}
                  className={inputCls}
                />
                <button type="button" onClick={handleAddVideoUrl} className="px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold shrink-0">
                  Attach Video URL
                </button>
              </div>

              {media.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {media.map((m) => (
                    <div key={m.id} className="relative rounded-xl overflow-hidden border border-slate-200 bg-white">
                      {m.type === 'image' ? (
                        <img src={m.src} alt="" className="w-full h-24 object-cover" />
                      ) : m.src.startsWith('data:video') || m.src.endsWith('.mp4') ? (
                        <video src={m.src} controls className="w-full h-24 object-cover bg-black" />
                      ) : (
                        <div className="h-24 p-2 flex flex-col items-center justify-center text-center bg-slate-900 text-white text-[10px]">
                          <Video className="w-5 h-5 mb-1 text-pryce-cyan" />
                          <span className="truncate w-full">{m.src}</span>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setMedia((prev) => prev.filter((x) => x.id !== m.id))}
                        className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Schedule Date</label>
                <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Schedule Time</label>
                <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)} className={inputCls} />
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  disabled={savingPost}
                  onClick={(e) => savePost(e as any, 'Pending Approval')}
                  className="px-4 py-2.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs"
                >
                  Submit for Approval
                </button>
                <button
                  type="submit"
                  disabled={savingPost}
                  className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-sm"
                >
                  {savingPost ? 'Saving...' : editingPostId ? 'Update Post' : 'Save & Schedule'}
                </button>
              </div>
            </div>
          </form>

          {/* Post Queue & Content Approval List */}
          <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-black font-display text-pryce-navy">Content Queue &amp; Approval Workflow</h3>
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...POST_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setPostFilter(st)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                      postFilter === st ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredPosts.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No posts in this view yet.</p>
            ) : (
              <div className="space-y-3">
                {filteredPosts.map((row) => {
                  const d = row.data;
                  const status = (POST_STATUSES.includes(d.status) ? d.status : 'Draft') as PostStatus;
                  const mList: MediaItem[] = Array.isArray(d.media) ? d.media : [];
                  return (
                    <div key={row.id} className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className={`font-bold px-2.5 py-0.5 rounded-full ${PLATFORM_BADGE[d.platform] || 'bg-slate-700 text-white'}`}>
                              {d.platform}
                            </span>
                            {d.accountHandle && <span className="font-semibold text-slate-500">{d.accountHandle}</span>}
                            <span className={`font-bold px-2.5 py-0.5 rounded-full ${POST_STATUS_BADGE[status]}`}>{status}</span>
                            <span className="inline-flex items-center space-x-1 text-slate-400">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>
                                {d.scheduledDate || '—'} {d.scheduledTime || ''}
                              </span>
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line">{d.caption}</p>
                          {mList.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {mList.map((m) =>
                                m.type === 'image' ? (
                                  <img key={m.id} src={m.src} alt="" className="w-16 h-16 rounded-lg object-cover border border-slate-200" />
                                ) : (
                                  <span key={m.id} className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[10px] font-bold">
                                    <Video className="w-3 h-3" />
                                    <span>Video Attached</span>
                                  </span>
                                )
                              )}
                            </div>
                          )}
                          {d.approvedBy && (
                            <div className="text-[10px] text-emerald-700 font-semibold">
                              Approved by {d.approvedBy}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => transitionPost(row, 'Pending Approval')}
                              className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-700"
                            >
                              <Send className="w-3 h-3" />
                              <span>Submit for Approval</span>
                            </button>
                          )}
                          {status === 'Pending Approval' && (
                            <>
                              <button
                                type="button"
                                onClick={() => transitionPost(row, 'Scheduled')}
                                className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Approve &amp; Schedule</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => transitionPost(row, 'Changes Requested')}
                                className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Request Changes</span>
                              </button>
                            </>
                          )}
                          {status === 'Scheduled' && (
                            <button
                              type="button"
                              onClick={() => transitionPost(row, 'Published')}
                              className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white"
                            >
                              <Send className="w-3 h-3" />
                              <span>Mark Published</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setMetricsRow(row);
                              setMetricsForm({
                                reach: String(d.reach ?? '0'),
                                likes: String(d.likes ?? '0'),
                                comments: String(d.comments ?? '0'),
                                shares: String(d.shares ?? '0'),
                                views: String(d.views ?? '0')
                              });
                            }}
                            className="inline-flex items-center space-x-1 text-[11px] font-bold px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-blue-50 text-[#1d4ed8]"
                          >
                            <BarChart3 className="w-3 h-3" />
                            <span>Metrics</span>
                          </button>
                          <button type="button" onClick={() => openEditPost(row)} className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563eb] hover:bg-blue-50">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm('Delete this post?')) return;
                              await tenantFetch(`/records/social_post/${row.id}`, { method: 'DELETE' });
                              toast.success('Post deleted.');
                              await posts.reload();
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {(num(d.reach) > 0 || num(d.likes) > 0 || num(d.views) > 0) && (
                        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-200/70 text-[11px] text-slate-600">
                          <span className="inline-flex items-center space-x-1"><Eye className="w-3.5 h-3.5 text-slate-400" /><strong>{num(d.reach).toLocaleString()}</strong> reach</span>
                          <span className="inline-flex items-center space-x-1"><Heart className="w-3.5 h-3.5 text-rose-500" /><strong>{num(d.likes).toLocaleString()}</strong> likes</span>
                          <span className="inline-flex items-center space-x-1"><MessageSquare className="w-3.5 h-3.5 text-[#2563eb]" /><strong>{num(d.comments).toLocaleString()}</strong> comments</span>
                          <span><strong>{num(d.shares).toLocaleString()}</strong> shares</span>
                          {num(d.views) > 0 && <span><strong>{num(d.views).toLocaleString()}</strong> video views</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: MULTI-ACCOUNT MANAGEMENT ==================== */}
      {view === 'accounts' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">Connected Social Media Accounts</h2>
              <p className="text-xs text-slate-500">Connect multiple pages &amp; profiles across Facebook, Instagram, LinkedIn, TikTok, X, and YouTube.</p>
            </div>
            <button type="button" onClick={openCreateAccount} className="inline-flex items-center space-x-1.5 bg-[#2563eb] text-white text-xs font-bold px-4 py-2 rounded-full">
              <Plus className="w-3.5 h-3.5" />
              <span>Add Account</span>
            </button>
          </div>

          {accounts.records.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
              <p className="text-sm font-bold text-pryce-navy">No social media accounts connected yet</p>
              <button type="button" onClick={openCreateAccount} className="bg-[#2563eb] text-white text-xs font-bold px-5 py-2.5 rounded-full">
                Connect First Account
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {accounts.records.map((acc) => {
                const d = acc.data;
                const fol = num(d.followers);
                const prev = num(d.previousFollowers || fol);
                const diff = fol - prev;
                const pct = prev > 0 ? (diff / prev) * 100 : 0;
                return (
                  <div key={acc.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${PLATFORM_BADGE[d.platform] || 'bg-slate-700 text-white'}`}>
                          {d.platform}
                        </span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${d.status === 'Disconnected' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                          {d.status || 'Connected'}
                        </span>
                      </div>
                      <div className="font-black text-base text-pryce-navy">{d.accountName || d.platform}</div>
                      <div className="text-xs text-slate-500">{d.handle || 'No handle set'}</div>
                      <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-50">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Followers</div>
                          <div className="font-black text-pryce-navy">{fol.toLocaleString()}</div>
                          <div className={`text-[10px] font-bold ${diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {diff >= 0 ? '+' : ''}
                            {diff.toLocaleString()} ({pct.toFixed(1)}%)
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Engagement</div>
                          <div className="font-black text-[#2563eb]">{num(d.engagement).toFixed(1)}%</div>
                          <div className="text-[10px] text-slate-400">Avg rate</div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <button type="button" onClick={() => openEditAccount(acc)} className="font-bold text-[#2563eb] hover:underline">
                        Edit / Update Growth
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm('Disconnect and remove this social account?')) return;
                          await tenantFetch(`/records/social/${acc.id}`, { method: 'DELETE' });
                          toast.success('Account removed.');
                          await accounts.reload();
                        }}
                        className="text-rose-600 hover:underline font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 3: SOCIAL INBOX (COMMENTS & MENTIONS) ==================== */}
      {view === 'inbox' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">Unified Social Inbox</h2>
              <p className="text-xs text-slate-500">Manage comments, mentions, and direct messages across connected platforms.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['All', 'Unread', 'Replied', 'Resolved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setInboxFilter(f)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    inboxFilter === f ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowInboxModal(true)}
                className="inline-flex items-center space-x-1 bg-[#2563eb] text-white text-xs font-bold px-3.5 py-1.5 rounded-full"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log Comment / Mention</span>
              </button>
            </div>
          </div>

          {filteredInbox.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-2 bg-slate-50/50">
              <p className="text-sm font-bold text-pryce-navy">Social Inbox is clear</p>
              <p className="text-xs text-slate-500">Log incoming comments, @mentions, or DMs here to reply and track resolution.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredInbox.map((row) => {
                const d = row.data;
                return (
                  <div key={row.id} className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${PLATFORM_BADGE[d.platform] || 'bg-slate-700 text-white'}`}>
                          {d.platform}
                        </span>
                        <span className="font-bold text-pryce-navy">{d.author}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-600">
                          {d.type || 'Comment'}
                        </span>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                          d.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : d.status === 'Replied' ? 'bg-blue-50 text-[#1d4ed8]' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {d.status || 'Unread'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {d.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await tenantFetch(`/records/social_inbox/${row.id}`, {
                                method: 'PUT',
                                body: { ...d, status: 'Resolved' }
                              });
                              toast.success('Marked resolved.');
                              await inbox.reload();
                            }}
                            className="text-[11px] font-bold text-emerald-600 hover:underline"
                          >
                            Mark Resolved
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await tenantFetch(`/records/social_inbox/${row.id}`, { method: 'DELETE' });
                            toast.success('Removed.');
                            await inbox.reload();
                          }}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-700">{d.message}</p>

                    {d.reply && (
                      <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
                        <span className="font-bold text-[#1d4ed8]">Reply ({d.repliedBy || 'Team'}): </span>
                        {d.reply}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        placeholder="Write a reply to this comment or mention..."
                        value={replyDrafts[row.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [row.id]: e.target.value }))}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => sendInboxReply(row)}
                        className="inline-flex items-center space-x-1 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold px-4 py-2 rounded-xl shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Reply</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== VIEW 4: ANALYTICS, FOLLOWER GROWTH & POST COMPARISON ==================== */}
      {view === 'analytics' && (
        <div className="space-y-6">
          {/* Follower Growth Tracking */}
          <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-black font-display text-pryce-navy">Follower Growth &amp; Engagement by Account</h2>
            {accounts.records.length === 0 ? (
              <p className="text-xs text-slate-400">Connect social accounts to track follower growth.</p>
            ) : (
              <div className="space-y-3">
                {accounts.records.map((acc) => {
                  const fol = num(acc.data.followers);
                  const prev = num(acc.data.previousFollowers || fol);
                  const delta = fol - prev;
                  const pct = prev > 0 ? (delta / prev) * 100 : 0;
                  const maxFol = Math.max(1, ...accounts.records.map((x) => num(x.data.followers)));
                  return (
                    <div key={acc.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">
                          {acc.data.platform} — {acc.data.accountName || acc.data.handle}
                        </span>
                        <span className="text-slate-600">
                          <strong>{fol.toLocaleString()}</strong> followers{' '}
                          <span className={`font-bold ${delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            ({delta >= 0 ? '+' : ''}
                            {delta.toLocaleString()} / {pct.toFixed(1)}%)
                          </span>{' '}
                          · Eng: <strong>{num(acc.data.engagement).toFixed(1)}%</strong>
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#2563eb] to-pryce-cyan rounded-full"
                          style={{ width: `${Math.max(4, (fol / maxFol) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Post-Performance Comparison */}
          <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">Post-Performance Comparison</h2>
              <p className="text-xs text-slate-500">Compare reach, likes, comments, shares, and engagement rate across all posts.</p>
            </div>
            {rankedPosts.length === 0 ? (
              <p className="text-xs text-slate-400">Create posts and log their performance metrics to compare them here.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 px-2">Platform &amp; Post</th>
                      <th className="py-2.5 px-2">Reach</th>
                      <th className="py-2.5 px-2">Likes</th>
                      <th className="py-2.5 px-2">Comments</th>
                      <th className="py-2.5 px-2">Shares</th>
                      <th className="py-2.5 px-2 text-right">Eng. Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rankedPosts.map((item) => (
                      <tr key={item.row.id} className="hover:bg-[#eef4ff]/60">
                        <td className="py-3 px-2 max-w-[260px]">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full mr-1.5 ${PLATFORM_BADGE[item.row.data.platform] || 'bg-slate-700 text-white'}`}>
                            {item.row.data.platform}
                          </span>
                          <span className="font-semibold text-slate-700 truncate inline-block align-middle max-w-[170px]">
                            {item.row.data.topic || item.row.data.caption}
                          </span>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                            <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${Math.max(4, (item.reach / maxReach) * 100)}%` }} />
                          </div>
                        </td>
                        <td className="py-3 px-2 font-bold text-slate-800">{item.reach.toLocaleString()}</td>
                        <td className="py-3 px-2">{item.likes.toLocaleString()}</td>
                        <td className="py-3 px-2">{item.comments.toLocaleString()}</td>
                        <td className="py-3 px-2">{item.shares.toLocaleString()}</td>
                        <td className="py-3 px-2 text-right font-black text-emerald-600">{item.engRate.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Connect / Edit Account Modal */}
      {showAcctModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">{editingAcctId ? 'Update Social Account' : 'Connect Social Media Account'}</h3>
              <button type="button" onClick={() => setShowAcctModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveAccount} className="p-6 space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Platform *</label>
                <select value={acctForm.platform} onChange={(e) => setAcctForm({ ...acctForm, platform: e.target.value as Platform })} className={inputCls}>
                  {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Account / Page Name *</label>
                <input required placeholder="e.g. Flycoded Tech Official" value={acctForm.accountName} onChange={(e) => setAcctForm({ ...acctForm, accountName: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Handle / Profile URL</label>
                <input placeholder="e.g. @flycodedtech" value={acctForm.handle} onChange={(e) => setAcctForm({ ...acctForm, handle: e.target.value })} className={inputCls} />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Followers</label>
                  <input type="number" min="0" value={acctForm.followers} onChange={(e) => setAcctForm({ ...acctForm, followers: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Prev. Followers</label>
                  <input type="number" min="0" value={acctForm.previousFollowers} onChange={(e) => setAcctForm({ ...acctForm, previousFollowers: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">Eng. Rate (%)</label>
                  <input type="number" min="0" step="0.1" value={acctForm.engagement} onChange={(e) => setAcctForm({ ...acctForm, engagement: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Connection Status</label>
                <select value={acctForm.status} onChange={(e) => setAcctForm({ ...acctForm, status: e.target.value })} className={inputCls}>
                  <option>Connected</option>
                  <option>Paused</option>
                  <option>Disconnected</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAcctModal(false)} className="px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button>
                <button type="submit" className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">Save Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Post Metrics Modal */}
      {metricsRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Update Post Performance Metrics</h3>
              <button type="button" onClick={() => setMetricsRow(null)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={savePostMetrics} className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['reach', 'Reach / Impressions'],
                  ['likes', 'Likes / Reactions'],
                  ['comments', 'Comments'],
                  ['shares', 'Shares / Reposts'],
                  ['views', 'Video Views']
                ].map(([k, label]) => (
                  <div key={k}>
                    <label className="block text-xs font-bold text-slate-600 mb-1">{label}</label>
                    <input
                      type="number"
                      min="0"
                      value={(metricsForm as any)[k]}
                      onChange={(e) => setMetricsForm({ ...metricsForm, [k]: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setMetricsRow(null)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">Save Metrics</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Social Inbox Message Modal */}
      {showInboxModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">Log Social Comment / Mention</h3>
              <button type="button" onClick={() => setShowInboxModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={saveInboxItem} className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Platform</label>
                  <select value={inboxForm.platform} onChange={(e) => setInboxForm({ ...inboxForm, platform: e.target.value as Platform })} className={inputCls}>
                    {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Type</label>
                  <select value={inboxForm.type} onChange={(e) => setInboxForm({ ...inboxForm, type: e.target.value })} className={inputCls}>
                    <option>Comment</option>
                    <option>Mention</option>
                    <option>DM</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Author / Handle *</label>
                <input required placeholder="e.g. @chidi_lagos" value={inboxForm.author} onChange={(e) => setInboxForm({ ...inboxForm, author: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Message / Comment *</label>
                <textarea required rows={3} placeholder="What did the customer ask or mention?" value={inboxForm.message} onChange={(e) => setInboxForm({ ...inboxForm, message: e.target.value })} className={inputCls} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowInboxModal(false)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">Add to Inbox</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
