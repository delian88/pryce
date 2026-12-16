import React, { useMemo, useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  Award,
  Users,
  Plus,
  Pencil,
  Trash2,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Upload,
  FileText,
  Video,
  Clock,
  Download,
  Printer,
  X,
  ShieldCheck
} from 'lucide-react';
import { tenantFetch, useTenantRecords, TenantRecordRow } from '../../lib/tenantApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
}

const CATEGORIES = [
  'Brand Identity & Voice',
  'Product Knowledge',
  'Sales Playbook & Objections',
  'CRM & ERP Tools',
  'Compliance & KYM Ethics',
  'ShotoraAI Operations'
];

const inputCls =
  'w-full px-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#2563eb] bg-white';

const emptyCourseForm = () => ({
  title: '',
  category: CATEGORIES[0],
  level: 'Beginner',
  durationMins: '20',
  passingScore: '70',
  status: 'Published',
  summary: '',
  content: '',
  videoUrl: '',
  materialUrl: '',
  materialName: '',
  assignedMarketers: [] as string[],
  quiz: [] as QuizQuestion[]
});

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > 900 * 1024) {
      reject(new Error('Training material must be under 900 KB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

interface Props {
  legacyMarketers: string[];
  searchQuery?: string;
  openCreateTrigger?: number;
}

export const BrandTrainingHub: React.FC<Props> = ({
  legacyMarketers,
  searchQuery = '',
  openCreateTrigger = 0
}) => {
  const { company, employee, hasPermission } = useAuth();
  const toast = useToast();
  const canManage = hasPermission('Manage marketers', 'Manage settings');

  const courses = useTenantRecords('training_course');
  const attempts = useTenantRecords('training_attempt');
  const kymMarketers = useTenantRecords('marketer_kym');

  const [tab, setTab] = useState<'courses' | 'progress' | 'certificates'>('courses');
  const [catFilter, setCatFilter] = useState('All');
  const [seeding, setSeeding] = useState(false);

  // Course Create / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyCourseForm);
  const [saving, setSaving] = useState(false);

  // Course Player & Quiz Modal
  const [playingRow, setPlayingRow] = useState<TenantRecordRow | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState<{
    scorePct: number;
    correctCount: number;
    totalQuestions: number;
    passed: boolean;
    certificateId: string;
  } | null>(null);

  // Certificate Print Modal
  const [certRow, setCertRow] = useState<TenantRecordRow | null>(null);

  React.useEffect(() => {
    if (openCreateTrigger > 0) {
      setEditingId(null);
      setForm(emptyCourseForm());
      setShowModal(true);
    }
  }, [openCreateTrigger]);

  const allMarketerNames = useMemo(() => {
    const set = new Set<string>(legacyMarketers);
    kymMarketers.records.forEach((m) => {
      if (m.data.fullName) set.add(String(m.data.fullName));
    });
    return Array.from(set).filter(Boolean);
  }, [legacyMarketers, kymMarketers.records]);

  const kpis = useMemo(() => {
    const published = courses.records.filter((c) => (c.data.status || 'Published') === 'Published').length;
    const passedAttempts = attempts.records.filter((a) => Boolean(a.data.passed));
    const avgScore = attempts.records.length
      ? Math.round(attempts.records.reduce((s, a) => s + (Number(a.data.scorePct) || 0), 0) / attempts.records.length)
      : 0;
    const certifiedLearners = new Set(passedAttempts.map((a) => String(a.data.learnerEmail || a.data.learnerName))).size;
    return { total: courses.records.length, published, certs: passedAttempts.length, avgScore, certifiedLearners };
  }, [courses.records, attempts.records]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.records.filter((c) => {
      if (catFilter !== 'All' && c.data.category !== catFilter) return false;
      if (!q) return true;
      return (
        String(c.data.title || '').toLowerCase().includes(q) ||
        String(c.data.category || '').toLowerCase().includes(q) ||
        String(c.data.summary || '').toLowerCase().includes(q)
      );
    });
  }, [courses.records, catFilter, searchQuery]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyCourseForm());
    setShowModal(true);
  };

  const openEdit = (row: TenantRecordRow) => {
    const d = row.data || {};
    setEditingId(row.id);
    setForm({
      ...emptyCourseForm(),
      ...d,
      durationMins: String(d.durationMins ?? '20'),
      passingScore: String(d.passingScore ?? '70'),
      assignedMarketers: Array.isArray(d.assignedMarketers) ? d.assignedMarketers : [],
      quiz: Array.isArray(d.quiz) ? d.quiz : []
    });
    setShowModal(true);
  };

  const handleMaterialUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setForm((prev) => ({ ...prev, materialUrl: dataUrl, materialName: file.name }));
      toast.success(`Attached "${file.name}"`);
    } catch (err: any) {
      toast.error(err?.message || 'Unable to attach file.');
    } finally {
      e.target.value = '';
    }
  };

  const addQuizQuestion = () => {
    setForm((prev) => ({
      ...prev,
      quiz: [
        ...prev.quiz,
        {
          id: `q_${Date.now()}`,
          question: '',
          options: ['', '', '', ''],
          correctIndex: 0
        }
      ]
    }));
  };

  const updateQuizQuestion = (idx: number, patch: Partial<QuizQuestion>) => {
    setForm((prev) => ({
      ...prev,
      quiz: prev.quiz.map((q, i) => (i === idx ? { ...q, ...patch } : q))
    }));
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      title: form.title.trim(),
      durationMins: Number(form.durationMins) || 15,
      passingScore: Number(form.passingScore) || 70
    };
    const r = await tenantFetch(editingId ? `/records/training_course/${editingId}` : '/records/training_course', {
      method: editingId ? 'PUT' : 'POST',
      body: payload
    });
    setSaving(false);
    if (r.ok) {
      toast.success(editingId ? 'Training course updated.' : 'Training course published!');
      setShowModal(false);
      await courses.reload();
    } else {
      toast.error(r.data.message || 'Unable to save course.');
    }
  };

  const handleSeedStarters = async () => {
    setSeeding(true);
    const r = await tenantFetch('/training/seed-starter', { method: 'POST' });
    setSeeding(false);
    if (r.ok) {
      toast.success(r.data.message || 'Starter curriculum added!');
      await courses.reload();
    } else {
      toast.error(r.data.message || 'Unable to load starter curriculum.');
    }
  };

  const openCoursePlayer = (row: TenantRecordRow) => {
    setPlayingRow(row);
    setAnswers({});
    setQuizResult(null);
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playingRow) return;
    const quiz: QuizQuestion[] = Array.isArray(playingRow.data.quiz) ? playingRow.data.quiz : [];
    const ansArray = quiz.map((_, idx) => (answers[idx] !== undefined ? answers[idx] : -1));
    setSubmittingQuiz(true);
    const r = await tenantFetch<any>(`/training/courses/${playingRow.id}/submit-quiz`, {
      method: 'POST',
      body: {
        answers: ansArray,
        learnerName: employee?.name || company?.contactName || 'Marketer'
      }
    });
    setSubmittingQuiz(false);
    if (r.ok) {
      setQuizResult({
        scorePct: r.data.scorePct,
        correctCount: r.data.correctCount,
        totalQuestions: r.data.totalQuestions,
        passed: r.data.passed,
        certificateId: r.data.certificateId || ''
      });
      if (r.data.passed) toast.success(r.data.message);
      else toast.info(r.data.message);
      await attempts.reload();
    } else {
      toast.error(r.data.message || 'Could not submit quiz.');
    }
  };

  // Marketer Progress Rows
  const progressRows = useMemo(() => {
    const published = courses.records.filter((c) => (c.data.status || 'Published') === 'Published');
    return allMarketerNames.map((name) => {
      const kym = kymMarketers.records.find((m) => String(m.data.fullName || '').toLowerCase() === name.toLowerCase());
      const email = String(kym?.data.email || '').toLowerCase();
      const myAttempts = attempts.records.filter(
        (a) =>
          String(a.data.learnerName || '').toLowerCase() === name.toLowerCase() ||
          (email && String(a.data.learnerEmail || '').toLowerCase() === email)
      );
      const passedCourseIds = new Set(myAttempts.filter((a) => a.data.passed).map((a) => a.data.courseId));
      const assigned = published.filter((c) => {
        const list: string[] = Array.isArray(c.data.assignedMarketers) ? c.data.assignedMarketers : [];
        return list.length === 0 || list.includes(name);
      });
      const avgScore = myAttempts.length
        ? Math.round(myAttempts.reduce((s, a) => s + (Number(a.data.scorePct) || 0), 0) / myAttempts.length)
        : 0;
      const pct = assigned.length > 0 ? Math.min(100, Math.round((passedCourseIds.size / assigned.length) * 100)) : 0;
      return {
        name,
        role: String(kym?.data.role || 'Field Marketer'),
        territory: String(kym?.data.territory || '—'),
        assignedCount: assigned.length,
        completedCount: passedCourseIds.size,
        avgScore,
        pct
      };
    });
  }, [allMarketerNames, courses.records, attempts.records, kymMarketers.records]);

  const passedCerts = attempts.records.filter((a) => Boolean(a.data.passed));

  const exportProgressCsv = () => {
    const headers = ['Marketer', 'Role', 'Territory', 'Assigned Courses', 'Completed Courses', 'Completion (%)', 'Avg Quiz Score (%)'];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = progressRows.map((r) => [r.name, r.role, r.territory, r.assignedCount, r.completedCount, r.pct, r.avgScore].map(esc).join(','));
    const csv = [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pryce-brand-training-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Training progress exported to CSV!');
  };

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Training Courses</div>
          <div className="text-2xl font-black font-display text-pryce-navy mt-1">
            {kpis.published} <span className="text-xs font-semibold text-slate-400">published / {kpis.total}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Certifications Issued</div>
          <div className="text-2xl font-black font-display text-emerald-600 mt-1">{kpis.certs}</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Avg Quiz Score</div>
          <div className="text-2xl font-black font-display text-[#2563eb] mt-1">{kpis.avgScore}%</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Certified Marketers</div>
          <div className="text-2xl font-black font-display text-indigo-600 mt-1">{kpis.certifiedLearners}</div>
        </div>
      </div>

      {/* Sub-Tabs & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-2xl">
          {[
            { id: 'courses' as const, label: `Courses (${courses.records.length})`, icon: <BookOpen className="w-3.5 h-3.5" /> },
            { id: 'progress' as const, label: `Marketer Progress (${progressRows.length})`, icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'certificates' as const, label: `Certifications (${passedCerts.length})`, icon: <Award className="w-3.5 h-3.5" /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t.id ? 'bg-white text-[#2563eb] shadow-xs' : 'text-slate-600 hover:text-pryce-navy'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarters}
              className="px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50"
            >
              {seeding ? 'Loading...' : 'Load Starter Curriculum'}
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-4 py-2.5 rounded-full shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Course</span>
            </button>
          </div>
        )}
      </div>

      {/* ==================== TAB 1: COURSES & CURRICULUM ==================== */}
      {tab === 'courses' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap gap-1.5">
            {['All', ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                  catFilter === cat ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-600 hover:bg-blue-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {courses.loading ? (
            <div className="h-32 rounded-2xl bg-slate-50 animate-pulse" />
          ) : filteredCourses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3 bg-slate-50/50">
              <p className="text-sm font-bold text-pryce-navy">No brand &amp; product training courses yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Create custom lessons with video links, study playbooks, and graded quizzes — or load our 3 ready-to-use starter courses in one click.
              </p>
              {canManage && (
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={handleSeedStarters} className="px-4 py-2.5 rounded-full border border-slate-200 bg-white text-xs font-bold text-pryce-navy">
                    Load 3 Starter Courses
                  </button>
                  <button type="button" onClick={openCreate} className="bg-[#2563eb] text-white font-bold text-xs px-5 py-2.5 rounded-full">
                    Create Custom Course
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredCourses.map((row) => {
                const d = row.data;
                const quizCount = Array.isArray(d.quiz) ? d.quiz.length : 0;
                const assigned: string[] = Array.isArray(d.assignedMarketers) ? d.assignedMarketers : [];
                const completions = attempts.records.filter((a) => a.data.courseId === row.id && a.data.passed).length;
                return (
                  <div key={row.id} className="rounded-2xl border border-slate-200/80 hover:border-blue-200 p-5 flex flex-col justify-between space-y-4 bg-slate-50/40">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8]">{d.category || 'Brand Voice'}</span>
                        <span className={`px-2.5 py-0.5 rounded-full ${d.status === 'Draft' ? 'bg-slate-200 text-slate-600' : 'bg-emerald-50 text-emerald-700'}`}>
                          {d.status || 'Published'}
                        </span>
                      </div>
                      <h3 className="text-base font-black font-display text-pryce-navy leading-snug">{d.title}</h3>
                      {d.summary && <p className="text-xs text-slate-600 line-clamp-2">{d.summary}</p>}
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                        <span className="inline-flex items-center space-x-1"><Clock className="w-3.5 h-3.5" /><span>{d.durationMins || 20} mins</span></span>
                        <span>Pass: <strong>{d.passingScore || 70}%</strong></span>
                        <span><strong>{quizCount}</strong> quiz Qs</span>
                        <span><strong>{completions}</strong> certified</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Assigned: <strong className="text-slate-600">{assigned.length ? assigned.join(', ') : 'All Marketers'}</strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
                      <button
                        type="button"
                        onClick={() => openCoursePlayer(row)}
                        className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold px-3.5 py-2 rounded-full shadow-xs"
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>Open &amp; Take Quiz</span>
                      </button>
                      {canManage && (
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => openEdit(row)} className="p-1.5 rounded-lg text-slate-400 hover:text-[#2563eb] hover:bg-blue-50">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!window.confirm(`Delete course "${d.title}"?`)) return;
                              await tenantFetch(`/records/training_course/${row.id}`, { method: 'DELETE' });
                              toast.success('Course deleted.');
                              await courses.reload();
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: MARKETER PROGRESS ==================== */}
      {tab === 'progress' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black font-display text-pryce-navy">Marketer Training Progress</h2>
              <p className="text-xs text-slate-500">Monitor curriculum completion and quiz scores across your sales &amp; marketing squad.</p>
            </div>
            <button
              type="button"
              onClick={exportProgressCsv}
              disabled={progressRows.length === 0}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {progressRows.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">Recruit marketers in Recruitment &amp; KYM to track their brand training progress.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px] text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-3">Marketer</th>
                    <th className="py-3 px-3">Completed</th>
                    <th className="py-3 px-3">Completion Progress</th>
                    <th className="py-3 px-3">Avg Quiz Score</th>
                    <th className="py-3 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {progressRows.map((r) => (
                    <tr key={r.name} className="hover:bg-[#eef4ff]/60">
                      <td className="py-3 px-3">
                        <div className="font-bold text-pryce-navy">{r.name}</div>
                        <div className="text-[11px] text-slate-400">{r.role} · {r.territory}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-700">
                        {r.completedCount} / {r.assignedCount} courses
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-28 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-[#2563eb] rounded-full" style={{ width: `${r.pct}%` }} />
                          </div>
                          <span className="text-xs font-bold text-slate-700">{r.pct}%</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-pryce-navy">{r.avgScore}%</td>
                      <td className="py-3 px-3 text-right">
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${r.pct === 100 && r.assignedCount > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                          {r.pct === 100 && r.assignedCount > 0 ? 'Fully Certified' : 'In Progress'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: CERTIFICATIONS ==================== */}
      {tab === 'certificates' && (
        <div className="bg-white rounded-3xl border border-slate-200/70 shadow-soft p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-black font-display text-pryce-navy">Issued Brand Certifications</h2>
            <p className="text-xs text-slate-500">Every marketer who passes a course quiz earns a verifiable certificate ID.</p>
          </div>

          {passedCerts.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No certifications issued yet. Open a course and pass its quiz to earn your first certificate.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {passedCerts.map((row) => {
                const d = row.data;
                return (
                  <div key={row.id} className="rounded-2xl border border-emerald-200/80 bg-emerald-50/30 p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                        <span className="font-mono text-emerald-700">{d.certificateId}</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{d.scorePct}% Pass</span>
                      </div>
                      <div className="font-black text-sm text-pryce-navy">{d.learnerName}</div>
                      <div className="text-xs font-semibold text-slate-600">{d.courseTitle}</div>
                      <div className="text-[11px] text-slate-400">
                        Earned {new Date(d.completedAt || row.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCertRow(row)}
                      className="inline-flex items-center justify-center space-x-1.5 bg-white border border-emerald-200 hover:bg-emerald-600 hover:text-white text-emerald-700 font-bold text-xs py-2 rounded-full transition-colors"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>View / Print Certificate</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== COURSE CREATE / EDIT MODAL ==================== */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
              <h3 className="font-bold text-base text-white">{editingId ? 'Edit Training Course' : 'Create Brand & Product Training Course'}</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveCourse} className="p-6 space-y-5 overflow-y-auto text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Course Title *</label>
                  <input required placeholder="e.g. Brand Voice & Sales Objection Mastery" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Mins</label>
                    <input type="number" min="5" value={form.durationMins} onChange={(e) => setForm({ ...form, durationMins: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Pass %</label>
                    <input type="number" min="0" max="100" value={form.passingScore} onChange={(e) => setForm({ ...form, passingScore: e.target.value })} className={inputCls} />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">Status</label>
                    <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputCls}>
                      <option>Published</option>
                      <option>Draft</option>
                    </select>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Short Summary</label>
                  <input placeholder="What will marketers learn in this course?" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Lesson Content / Training Script</label>
                  <textarea rows={5} placeholder="Write the full product knowledge, brand messaging guidelines, and sales script..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Training Video URL (Optional)</label>
                  <input placeholder="https://youtube.com/... or Loom / MP4 link" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Upload Study Playbook / Slides (PDF/Image)</label>
                  <label className="flex items-center justify-between px-3 py-2 border border-slate-200 rounded-xl cursor-pointer hover:border-[#2563eb] bg-slate-50">
                    <span className="text-xs text-slate-600 truncate">{form.materialName || (form.materialUrl ? 'Material uploaded' : 'Choose file...')}</span>
                    <Upload className="w-4 h-4 text-[#2563eb] shrink-0" />
                    <input type="file" accept=".pdf,image/*" className="hidden" onChange={handleMaterialUpload} />
                  </label>
                </div>
              </div>

              {/* Assign Marketers */}
              {allMarketerNames.length > 0 && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    Assign Specific Marketers <span className="font-normal text-slate-400">(leave unchecked to assign to All Marketers)</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/60">
                    {allMarketerNames.map((m) => {
                      const checked = form.assignedMarketers.includes(m);
                      return (
                        <label key={m} className="flex items-center space-x-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setForm((prev) => ({
                                ...prev,
                                assignedMarketers: checked
                                  ? prev.assignedMarketers.filter((x) => x !== m)
                                  : [...prev.assignedMarketers, m]
                              }))
                            }
                          />
                          <span className="truncate">{m}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Interactive Quiz Builder */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#2563eb]">
                    Certification Quiz Questions ({form.quiz.length})
                  </span>
                  <button
                    type="button"
                    onClick={addQuizQuestion}
                    className="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] text-xs font-bold px-3 py-1.5 rounded-full"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                {form.quiz.map((q, qIdx) => (
                  <div key={q.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[#2563eb]">Q{qIdx + 1}</span>
                      <input
                        required
                        placeholder="Enter quiz question..."
                        value={q.question}
                        onChange={(e) => updateQuizQuestion(qIdx, { question: e.target.value })}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, quiz: prev.quiz.filter((_, i) => i !== qIdx) }))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct_${q.id}`}
                            checked={q.correctIndex === oIdx}
                            onChange={() => updateQuizQuestion(qIdx, { correctIndex: oIdx })}
                            title="Mark as correct answer"
                          />
                          <input
                            required
                            placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...q.options] as [string, string, string, string];
                              nextOpts[oIdx] = e.target.value;
                              updateQuizQuestion(qIdx, { options: nextOpts });
                            }}
                            className={inputCls}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-xs text-slate-600">Cancel</button>
                <button type="submit" disabled={saving} className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs px-6 py-2.5 rounded-full disabled:opacity-50">
                  {saving ? 'Saving...' : editingId ? 'Save Course' : 'Publish Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== INTERACTIVE COURSE PLAYER & QUIZ MODAL ==================== */}
      {playingRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          {(() => {
            const d = playingRow.data;
            const quiz: QuizQuestion[] = Array.isArray(d.quiz) ? d.quiz : [];
            return (
              <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
                <div className="bg-gradient-to-r from-[#2563eb] to-pryce-navy px-6 py-4 text-white flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">{d.category} · {d.durationMins || 20} mins</div>
                    <h3 className="font-black text-lg text-white">{d.title}</h3>
                  </div>
                  <button type="button" onClick={() => setPlayingRow(null)}><X className="w-5 h-5" /></button>
                </div>

                <div className="p-6 space-y-5 overflow-y-auto text-sm">
                  {(d.videoUrl || d.materialUrl) && (
                    <div className="flex flex-wrap gap-2">
                      {d.videoUrl && (
                        <a
                          href={d.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center space-x-1.5 bg-indigo-50 text-indigo-700 font-bold text-xs px-4 py-2 rounded-full"
                        >
                          <Video className="w-4 h-4" />
                          <span>Watch Training Video</span>
                        </a>
                      )}
                      {d.materialUrl && (
                        <a
                          href={d.materialUrl}
                          download={d.materialName || 'training-playbook.pdf'}
                          className="inline-flex items-center space-x-1.5 bg-blue-50 text-[#1d4ed8] font-bold text-xs px-4 py-2 rounded-full"
                        >
                          <FileText className="w-4 h-4" />
                          <span>Download Study Material</span>
                        </a>
                      )}
                    </div>
                  )}

                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 whitespace-pre-line leading-relaxed text-slate-700 text-xs sm:text-sm">
                    {d.content || d.summary || 'Complete the certification quiz below.'}
                  </div>

                  {quizResult ? (
                    <div className={`p-5 rounded-2xl border text-center space-y-2 ${quizResult.passed ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                      {quizResult.passed ? <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-600" /> : <XCircle className="w-10 h-10 mx-auto text-rose-600" />}
                      <div className="text-xl font-black font-display">Score: {quizResult.scorePct}% ({quizResult.correctCount}/{quizResult.totalQuestions})</div>
                      {quizResult.passed ? (
                        <p className="text-xs font-semibold">
                          Certified! Your Certificate ID is <strong className="font-mono">{quizResult.certificateId}</strong>. View it anytime under the <strong>Certifications</strong> tab.
                        </p>
                      ) : (
                        <p className="text-xs">Passing score is {d.passingScore || 70}%. Review the lesson and retake the quiz.</p>
                      )}
                      <button type="button" onClick={() => setQuizResult(null)} className="mt-2 px-4 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700">
                        Retake Quiz
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitQuiz} className="space-y-4 pt-3 border-t border-slate-100">
                      <div className="text-xs font-black uppercase tracking-wider text-[#2563eb]">
                        Certification Assessment (Pass: {d.passingScore || 70}%)
                      </div>
                      {quiz.length === 0 ? (
                        <p className="text-xs text-slate-500">No quiz questions attached. Click below to mark this course completed and earn your certificate.</p>
                      ) : (
                        quiz.map((q, qIdx) => (
                          <div key={q.id || qIdx} className="p-4 rounded-2xl border border-slate-200 space-y-2">
                            <div className="font-bold text-pryce-navy text-xs sm:text-sm">
                              {qIdx + 1}. {q.question}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {q.options.map((opt, oIdx) => (
                                <label
                                  key={oIdx}
                                  className={`flex items-center space-x-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                                    answers[qIdx] === oIdx ? 'bg-blue-50 border-[#2563eb] font-bold text-[#1d4ed8]' : 'bg-white border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    required
                                    name={`ans_${qIdx}`}
                                    checked={answers[qIdx] === oIdx}
                                    onChange={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={submittingQuiz}
                          className="inline-flex items-center space-x-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-sm disabled:opacity-50"
                        >
                          <GraduationCap className="w-4 h-4" />
                          <span>{submittingQuiz ? 'Grading...' : quiz.length ? 'Submit Quiz for Certification' : 'Mark Completed & Certify'}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* ==================== PRINTABLE CERTIFICATE MODAL ==================== */}
      {certRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl overflow-hidden">
            <div className="p-8 text-center border-8 border-double border-[#2563eb]/30 m-4 rounded-2xl space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563eb] mx-auto flex items-center justify-center">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563eb]">
                {company?.companyName} · Pryce Brand Academy
              </div>
              <h3 className="text-2xl font-black font-display text-pryce-navy">Certificate of Brand Mastery</h3>
              <p className="text-xs text-slate-500">This certifies that</p>
              <div className="text-2xl font-black text-[#1d4ed8]">{certRow.data.learnerName}</div>
              <p className="text-xs text-slate-600">
                has successfully completed <strong>{certRow.data.courseTitle}</strong> with a verified score of{' '}
                <strong>{certRow.data.scorePct}%</strong>.
              </p>
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>ID: <strong className="font-mono text-pryce-navy">{certRow.data.certificateId}</strong></span>
                <span>Issued: <strong>{new Date(certRow.data.completedAt || certRow.createdAt).toLocaleDateString()}</strong></span>
              </div>
            </div>
            <div className="px-6 pb-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-700"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
              <button type="button" onClick={() => setCertRow(null)} className="px-5 py-2 rounded-full bg-[#2563eb] text-white text-xs font-bold">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
