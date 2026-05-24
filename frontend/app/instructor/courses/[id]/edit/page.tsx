'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Save, Plus, Trash2, GripVertical,
  ChevronRight, FileText, BookOpen,
  Eye, Loader2, Check, Sparkles, Bot,
  PlayCircle, ClipboardList, File, Globe, Layers,
  DollarSign, Layers2, Image as ImageIcon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../../../../lib/store';
import { formatPrice } from '../../../../../lib/utils';
import api from '../../../../../lib/api';
import Navbar from '../../../../../components/layout/navbar';
import { Skeleton } from '../../../../../components/ui/skeleton';

function extractYoutubeId(input: string): string {
  const s = input.trim();
  const m = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  return s;
}

const LESSON_TYPE_CFG: Record<string, { icon: any; label: string; color: string }> = {
  VIDEO: { icon: PlayCircle,   label: 'Video',  color: '#6C2BD9' },
  PDF:   { icon: File,         label: 'PDF',    color: '#F59E0B' },
  TEXT:  { icon: FileText,     label: 'Matn',   color: '#2563EB' },
  QUIZ:  { icon: ClipboardList,label: 'Quiz',   color: '#10B981' },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  DRAFT:     { label: 'Qoralama',      color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  PUBLISHED: { label: 'Nashr etilgan', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  ARCHIVED:  { label: 'Arxivlangan',   color: '#6B7280', bg: 'rgba(107,114,128,0.12)' },
};

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-xs font-semibold uppercase tracking-wider mb-2"
      style={{ color: 'rgba(255,255,255,0.4)' }}>
      {children}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
  );
}

function InputField({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none transition-all"
      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', ...props.style }}
      onFocus={e => (e.currentTarget.style.borderColor = 'rgba(108,43,217,0.7)')}
      onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
    />
  );
}

function TextareaField({ ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none transition-all resize-none"
      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', ...props.style }}
      onFocus={e => (e.currentTarget.style.borderColor = 'rgba(108,43,217,0.7)')}
      onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
    />
  );
}

function SectionCard({ title, icon: Icon, color = '#6C2BD9', children }: {
  title: string; icon: any; color?: string; children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl overflow-hidden"
      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
      <div className="flex items-center gap-3 px-6 py-4"
        style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}18` }}>
          <Icon className="w-4 h-4" style={{ color }} />
        </div>
        <h3 className="font-semibold text-white">{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function AddLessonModal({ moduleId, courseId, onClose, onSaved }: {
  moduleId: string; courseId: string; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({
    title: '', type: 'VIDEO', youtubeVideoId: '', content: '', isFreePreview: false,
  });
  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const mutation = useMutation({
    mutationFn: (data: any) => api.post(`/courses/${courseId}/modules/${moduleId}/lessons`, data),
    onSuccess: () => { onSaved(); onClose(); },
  });

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 20 }}
        className="w-full max-w-md rounded-3xl p-6"
        style={{ background: '#1A1A2E', border: '1px solid rgba(255,255,255,0.1)' }}
      >
        <h3 className="text-lg font-bold text-white mb-5">Yangi dars qo'shish</h3>

        <div className="space-y-4">
          <div>
            <FieldLabel required>Dars nomi</FieldLabel>
            <InputField placeholder="Dars nomi" value={form.title} onChange={e => set('title', e.target.value)} />
          </div>

          <div>
            <FieldLabel>Tur</FieldLabel>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(LESSON_TYPE_CFG).map(([val, cfg]) => (
                <button
                  key={val}
                  onClick={() => set('type', val)}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm transition-all"
                  style={{
                    background: form.type === val ? `${cfg.color}18` : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${form.type === val ? `${cfg.color}50` : 'rgba(255,255,255,0.08)'}`,
                    color: form.type === val ? cfg.color : 'rgba(255,255,255,0.5)',
                  }}
                >
                  <cfg.icon className="w-4 h-4 flex-shrink-0" /> {cfg.label}
                </button>
              ))}
            </div>
          </div>

          {form.type === 'VIDEO' && (
            <div>
              <FieldLabel>YouTube URL yoki Video ID</FieldLabel>
              <InputField
                placeholder="https://youtube.com/watch?v=... yoki dQw4w9WgXcQ"
                value={form.youtubeVideoId}
                onChange={e => set('youtubeVideoId', extractYoutubeId(e.target.value))}
              />
              {form.youtubeVideoId && (
                <p className="text-xs mt-1" style={{ color: '#10B981' }}>
                  Video ID: <span className="font-mono">{form.youtubeVideoId}</span>
                </p>
              )}
            </div>
          )}

          {(form.type === 'TEXT' || form.type === 'PDF') && (
            <div>
              <FieldLabel>Kontent / URL</FieldLabel>
              <TextareaField rows={3} placeholder="Matn yoki PDF URL" value={form.content} onChange={e => set('content', e.target.value)} />
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={() => set('isFreePreview', !form.isFreePreview)}
              className="w-9 h-5 rounded-full relative transition-all flex-shrink-0"
              style={{ background: form.isFreePreview ? '#10B981' : 'rgba(255,255,255,0.1)' }}
            >
              <motion.div animate={{ x: form.isFreePreview ? 16 : 2 }} transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute top-0.5 w-4 h-4 rounded-full bg-white" />
            </button>
            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.6)' }}>Bepul ko'rish (ro'yxatdan o'tmagan talabalar uchun)</span>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium transition-all"
            style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}>
            Bekor qilish
          </button>
          <button
            onClick={() => mutation.mutate(form)}
            disabled={!form.title.trim() || mutation.isPending}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
          >
            {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Qo'shish
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function EditCoursePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();

  const [activeTab, setActiveTab] = useState<'info' | 'curriculum' | 'ai'>('info');
  const [savedInfo, setSavedInfo] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [addLessonTo, setAddLessonTo] = useState<string | null>(null);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [addingModule, setAddingModule] = useState(false);

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'INSTRUCTOR' && user.role !== 'ADMIN') router.push('/dashboard');
  }, [user, router]);

  const { data: course, isLoading } = useQuery<any>({
    queryKey: ['instructor-course', id],
    queryFn: () => api.get(`/courses/${id}`).then(r => r.data),
    enabled: !!id,
  });

  const modules: any[] = course?.modules ?? [];

  const [form, setForm] = useState<any>({});
  useEffect(() => {
    if (course) setForm({
      title: course.title ?? '',
      description: course.description ?? '',
      shortDescription: course.shortDescription ?? '',
      price: course.price ?? '',
      discountPrice: course.discountPrice ?? '',
      thumbnailUrl: course.thumbnailUrl ?? '',
      status: course.status ?? 'DRAFT',
      aiEnabled: course.aiEnabled ?? false,
      aiSystemPrompt: course.aiSystemPrompt ?? '',
      aiModel: course.aiModel ?? 'llama-3.1-70b-versatile',
    });
  }, [course]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put(`/courses/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['instructor-course', id] });
      setSavedInfo(true);
      setTimeout(() => setSavedInfo(false), 2500);
    },
  });

  const addModuleMutation = useMutation({
    mutationFn: (title: string) => api.post(`/courses/${id}/modules`, { title, orderIndex: modules.length }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['instructor-course', id] }); setNewModuleTitle(''); setAddingModule(false); },
  });

  const deleteModuleMutation = useMutation({
    mutationFn: (moduleId: string) => api.delete(`/courses/${id}/modules/${moduleId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['instructor-course', id] }),
  });

  const deleteLessonMutation = useMutation({
    mutationFn: ({ moduleId, lessonId }: any) => api.delete(`/courses/${id}/modules/${moduleId}/lessons/${lessonId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['instructor-course', id] }),
  });

  const toggleModule = (mid: string) => {
    setExpandedModules(prev => {
      const next = new Set(prev);
      next.has(mid) ? next.delete(mid) : next.add(mid);
      return next;
    });
  };

  const TABS = [
    { id: 'info',       label: 'Asosiy',     icon: BookOpen },
    { id: 'curriculum', label: 'Dastur',      icon: Layers2 },
    { id: 'ai',         label: 'AI sozlama',  icon: Bot },
  ] as const;

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: '#0F0F1A' }}>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-10 space-y-4">
          {[1,2,3].map(i => <Skeleton key={i} className="h-32 rounded-3xl" style={{ background: 'rgba(255,255,255,0.04)' }} />)}
        </div>
      </div>
    );
  }

  const st = STATUS_CFG[form.status ?? 'DRAFT'] ?? STATUS_CFG.DRAFT;

  return (
    <div className="min-h-screen" style={{ background: '#0F0F1A' }}>
      <Navbar />

      {/* AddLesson modal */}
      <AnimatePresence>
        {addLessonTo && (
          <AddLessonModal
            moduleId={addLessonTo}
            courseId={id}
            onClose={() => setAddLessonTo(null)}
            onSaved={() => qc.invalidateQueries({ queryKey: ['instructor-course', id] })}
          />
        )}
      </AnimatePresence>

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.01)' }}>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link href="/instructor/courses">
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-all"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
              >
                <ArrowLeft className="w-4 h-4" />
              </motion.button>
            </Link>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-white truncate">{course?.title ?? 'Kursni tahrirlash'}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="px-2 py-0.5 rounded-full text-xs font-medium"
                  style={{ background: st.bg, color: st.color }}>
                  {st.label}
                </span>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                  {course?.studentsCount ?? 0} talaba
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <Link href={`/courses/${id}`} target="_blank">
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium"
                style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
              >
                <Eye className="w-3.5 h-3.5" /> Ko'rish
              </motion.button>
            </Link>
            {activeTab === 'info' && (
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={() => updateMutation.mutate(form)}
                disabled={updateMutation.isPending}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white transition-all"
                style={{ background: savedInfo ? '#10B981' : 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                {updateMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> :
                 savedInfo ? <><Check className="w-3.5 h-3.5" /> Saqlandi</> :
                 <><Save className="w-3.5 h-3.5" /> Saqlash</>}
              </motion.button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 flex gap-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className="flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-all"
              style={{
                borderColor: activeTab === t.id ? '#6C2BD9' : 'transparent',
                color: activeTab === t.id ? '#A78BFA' : 'rgba(255,255,255,0.4)',
              }}
            >
              <t.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <main className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">

          {/* ── INFO TAB ───────────────────────────────────────────────── */}
          {activeTab === 'info' && (
            <motion.div key="info" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6">

              {/* Left: main form */}
              <div className="lg:col-span-2 space-y-5">
                <SectionCard title="Asosiy ma'lumotlar" icon={BookOpen}>
                  <div className="space-y-4">
                    <div>
                      <FieldLabel required>Kurs nomi</FieldLabel>
                      <InputField value={form.title ?? ''} onChange={e => set('title', e.target.value)} placeholder="Kurs nomi" />
                    </div>
                    <div>
                      <FieldLabel>Qisqa tavsif</FieldLabel>
                      <InputField value={form.shortDescription ?? ''} onChange={e => set('shortDescription', e.target.value)} placeholder="Qisqa tavsif (katalogda ko'rinadi)" />
                    </div>
                    <div>
                      <FieldLabel>To'liq tavsif</FieldLabel>
                      <TextareaField rows={6} value={form.description ?? ''} onChange={e => set('description', e.target.value)} placeholder="Kurs haqida batafsil..." />
                    </div>
                  </div>
                </SectionCard>

                <SectionCard title="Narx" icon={DollarSign} color="#10B981">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <FieldLabel>Asosiy narx (so'm)</FieldLabel>
                      <InputField type="number" value={form.price ?? ''} onChange={e => set('price', e.target.value)} placeholder="299000" />
                    </div>
                    <div>
                      <FieldLabel>Chegirmali narx</FieldLabel>
                      <InputField type="number" value={form.discountPrice ?? ''} onChange={e => set('discountPrice', e.target.value)} placeholder="199000" />
                    </div>
                  </div>
                  {form.price && (
                    <div className="mt-4 flex items-center gap-3 p-3 rounded-xl"
                      style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
                      <span className="text-lg font-bold" style={{ color: '#10B981' }}>
                        {Number(form.discountPrice || form.price).toLocaleString('uz-UZ')} so'm
                      </span>
                      {form.discountPrice && (
                        <span className="text-sm line-through" style={{ color: 'rgba(255,255,255,0.3)' }}>
                          {Number(form.price).toLocaleString('uz-UZ')} so'm
                        </span>
                      )}
                    </div>
                  )}
                </SectionCard>
              </div>

              {/* Right: sidebar settings */}
              <div className="space-y-5">
                <SectionCard title="Holat" icon={Globe} color="#F59E0B">
                  <div className="space-y-2">
                    {Object.entries(STATUS_CFG).map(([val, cfg]) => (
                      <button key={val} onClick={() => set('status', val)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all"
                        style={{
                          background: form.status === val ? cfg.bg : 'rgba(255,255,255,0.03)',
                          border: `1px solid ${form.status === val ? `${cfg.color}40` : 'rgba(255,255,255,0.06)'}`,
                        }}>
                        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.color }} />
                        <span className="text-sm font-medium" style={{ color: form.status === val ? cfg.color : 'rgba(255,255,255,0.5)' }}>
                          {cfg.label}
                        </span>
                        {form.status === val && <Check className="w-4 h-4 ml-auto" style={{ color: cfg.color }} />}
                      </button>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard title="Muqova rasmi" icon={ImageIcon} color="#2563EB">
                  <div>
                    <InputField value={form.thumbnailUrl ?? ''} onChange={e => set('thumbnailUrl', e.target.value)} placeholder="https://..." />
                    {form.thumbnailUrl && (
                      <div className="mt-3 rounded-xl overflow-hidden h-36 w-full">
                        <img src={form.thumbnailUrl} alt="thumbnail" className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </SectionCard>
              </div>
            </motion.div>
          )}

          {/* ── CURRICULUM TAB ─────────────────────────────────────────── */}
          {activeTab === 'curriculum' && (
            <motion.div key="curriculum" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="space-y-4">

              <div className="flex items-center justify-between mb-2">
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  <span className="text-white font-semibold">{modules.length}</span> ta modul,{' '}
                  <span className="text-white font-semibold">
                    {modules.reduce((s: number, m: any) => s + (m.lessons?.length ?? 0), 0)}
                  </span> ta dars
                </p>
                <motion.button
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setAddingModule(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                >
                  <Plus className="w-4 h-4" /> Modul qo'shish
                </motion.button>
              </div>

              {/* Add module inline */}
              <AnimatePresence>
                {addingModule && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-2 p-4 rounded-2xl mb-4"
                      style={{ background: 'rgba(108,43,217,0.08)', border: '1px solid rgba(108,43,217,0.2)' }}>
                      <input
                        autoFocus
                        value={newModuleTitle}
                        onChange={e => setNewModuleTitle(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && newModuleTitle.trim() && addModuleMutation.mutate(newModuleTitle.trim())}
                        placeholder="Modul nomi..."
                        className="flex-1 bg-transparent outline-none text-sm text-white placeholder:text-purple-300/40"
                      />
                      <button onClick={() => { setAddingModule(false); setNewModuleTitle(''); }}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                        style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
                        Bekor
                      </button>
                      <button
                        onClick={() => newModuleTitle.trim() && addModuleMutation.mutate(newModuleTitle.trim())}
                        disabled={!newModuleTitle.trim() || addModuleMutation.isPending}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
                        style={{ background: '#6C2BD9' }}>
                        {addModuleMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                        Saqlash
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {modules.length === 0 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex flex-col items-center py-20 text-center">
                  <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-5"
                    style={{ background: 'rgba(108,43,217,0.08)', border: '1px dashed rgba(108,43,217,0.3)' }}>
                    <Layers2 className="w-10 h-10" style={{ color: 'rgba(108,43,217,0.5)' }} />
                  </div>
                  <p className="text-white font-semibold mb-2">Hali modul yo'q</p>
                  <p className="text-sm mb-6" style={{ color: 'rgba(255,255,255,0.4)' }}>Modul va darslargizni tartiblab qo'shing</p>
                </motion.div>
              ) : (
                <div className="space-y-3">
                  {modules.map((module: any, mi: number) => {
                    const expanded = expandedModules.has(module.id);
                    return (
                      <motion.div key={module.id} layout
                        className="rounded-2xl overflow-hidden"
                        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>

                        {/* Module header */}
                        <div className="flex items-center gap-3 px-4 py-3 cursor-pointer"
                          style={{ borderBottom: expanded ? '1px solid rgba(255,255,255,0.06)' : 'none' }}
                          onClick={() => toggleModule(module.id)}>
                          <GripVertical className="w-4 h-4 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.2)' }} />
                          <div className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                            {mi + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{module.title}</p>
                            <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                              {module.lessons?.length ?? 0} ta dars
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <motion.button
                              whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                              onClick={e => { e.stopPropagation(); if (confirm('Modulni o\'chirishni tasdiqlaysizmi?')) deleteModuleMutation.mutate(module.id); }}
                              className="p-1.5 rounded-lg transition-all"
                              style={{ color: 'rgba(255,255,255,0.3)' }}
                              onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
                              onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.3)')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </motion.button>
                            <motion.div animate={{ rotate: expanded ? 90 : 0 }} className="p-1">
                              <ChevronRight className="w-4 h-4" style={{ color: 'rgba(255,255,255,0.3)' }} />
                            </motion.div>
                          </div>
                        </div>

                        {/* Lessons */}
                        <AnimatePresence>
                          {expanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}
                              className="overflow-hidden"
                            >
                              <div className="px-4 py-2 space-y-1">
                                {(module.lessons ?? []).map((lesson: any, li: number) => {
                                  const lcfg = LESSON_TYPE_CFG[lesson.type] ?? LESSON_TYPE_CFG.TEXT;
                                  return (
                                    <div key={lesson.id}
                                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all group"
                                      style={{ background: 'rgba(255,255,255,0.02)' }}
                                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                                      onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}>
                                      <GripVertical className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.15)' }} />
                                      <div className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
                                        style={{ background: `${lcfg.color}18` }}>
                                        <lcfg.icon className="w-3.5 h-3.5" style={{ color: lcfg.color }} />
                                      </div>
                                      <span className="flex-1 text-sm text-white truncate">{lesson.title}</span>
                                      {lesson.isFreePreview && (
                                        <span className="text-xs px-2 py-0.5 rounded-full"
                                          style={{ background: 'rgba(16,185,129,0.12)', color: '#10B981' }}>Bepul</span>
                                      )}
                                      <motion.button
                                        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                                        onClick={() => { if (confirm('Darsni o\'chirishni tasdiqlaysizmi?')) deleteLessonMutation.mutate({ moduleId: module.id, lessonId: lesson.id }); }}
                                        className="p-1 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                        style={{ color: '#EF4444' }}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </motion.button>
                                    </div>
                                  );
                                })}

                                <motion.button
                                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                                  onClick={() => setAddLessonTo(module.id)}
                                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all mt-2"
                                  style={{
                                    background: 'rgba(108,43,217,0.06)',
                                    border: '1px dashed rgba(108,43,217,0.3)',
                                    color: 'rgba(108,43,217,0.8)',
                                  }}
                                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(108,43,217,0.12)'; }}
                                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(108,43,217,0.06)'; }}
                                >
                                  <Plus className="w-3.5 h-3.5" /> Dars qo'shish
                                </motion.button>
                              </div>
                              <div className="h-2" />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* ── AI TAB ─────────────────────────────────────────────────── */}
          {activeTab === 'ai' && (
            <motion.div key="ai" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              className="max-w-2xl space-y-5">

              <SectionCard title="AI assistant sozlamalari" icon={Sparkles} color="#6C2BD9">
                <div className="space-y-5">
                  {/* Toggle */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-white mb-0.5">AI assistant</p>
                      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
                        Talabalar kurs davomida AI dan savol so'ray oladi
                      </p>
                    </div>
                    <button
                      onClick={() => set('aiEnabled', !form.aiEnabled)}
                      className="relative w-12 h-6 rounded-full transition-all flex-shrink-0"
                      style={{ background: form.aiEnabled ? '#6C2BD9' : 'rgba(255,255,255,0.1)' }}
                    >
                      <motion.div
                        animate={{ x: form.aiEnabled ? 24 : 2 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="absolute top-1 w-4 h-4 rounded-full bg-white"
                      />
                    </button>
                  </div>

                  <AnimatePresence>
                    {form.aiEnabled && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }} className="overflow-hidden space-y-4">

                        <div>
                          <FieldLabel>AI model</FieldLabel>
                          <select
                            value={form.aiModel ?? 'llama-3.1-70b-versatile'}
                            onChange={e => set('aiModel', e.target.value)}
                            className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none appearance-none cursor-pointer"
                            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                          >
                            <option value="llama-3.1-70b-versatile" style={{ background: '#1A1A2E' }}>Llama 3.1 70B (tavsiya etiladi)</option>
                            <option value="llama-3.1-8b-instant" style={{ background: '#1A1A2E' }}>Llama 3.1 8B (tezroq)</option>
                          </select>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <FieldLabel>System prompt</FieldLabel>
                            <button
                              type="button"
                              onClick={() => {
                                const templates: Record<string, string> = {
                                  lang: `Siz "${form.title}" kursining AI til o'qituvchisisiz.\nTalabaga ${form.language === 'uz' ? "o'zbek" : form.language} tilida o'rgating.\n\nQoidalar:\n- Grammatika savollariga misol bilan javob ber\n- Talaba xato yozsa to'g'rila\n- Yangi so'zlarni kontekst bilan tushuntir\n- Qisqa va rag'batlantiruvchi bo'l`,
                                  prog: `Siz "${form.title}" kursining AI dasturlash ustozisiz.\n\nQoidalar:\n- Kod bloklari bilan aniq misollar ko'rsat\n- Xatolarni tushuntir va to'g'ri yozilishini ko'rsat\n- Yechimni to'g'ridan-to'g'ri berma — yo'naltir\n- Faqat ${form.title} mavzusida yordam ber`,
                                  design: `Siz "${form.title}" kursining AI dizayn ustozisiz.\n\nQoidalar:\n- Rang, tipografiya, kompozitsiya bo'yicha maslahat ber\n- Amaliy topshiriqlar taklif qil\n- Faqat dizayn mavzularida yordam ber`,
                                  ai: `Siz "${form.title}" kursining AI/ML ustoz assistentisiz.\n\nQoidalar:\n- Matematik tushunchalarni oddiy tushuntir\n- Algoritm va modellarni misol bilan ko'rsat\n- Bosqichma-bosqich tushuntir\n- Faqat AI/ML mavzularida yordam ber`,
                                  general: `Siz "${form.title}" kursining AI ustoz assistentisiz.\n\nQoidalar:\n- Faqat kursga oid savollarga javob ber\n- Aniq va foydali javoblar ber\n- Misol va amaliy topshiriqlar taklif qil`,
                                };
                                const title = form.title?.toLowerCase() ?? '';
                                const auto =
                                  title.includes('tili') || title.includes('lang') || title.includes('turk') || title.includes('ingliz') ? templates.lang
                                  : title.includes('python') || title.includes('javascript') || title.includes('react') || title.includes('dastur') ? templates.prog
                                  : title.includes('dizayn') || title.includes('figma') || title.includes('ui') ? templates.design
                                  : title.includes('ai') || title.includes('ml') || title.includes('machine') ? templates.ai
                                  : templates.general;
                                set('aiSystemPrompt', auto);
                              }}
                              className="text-xs px-2.5 py-1 rounded-lg transition-all flex items-center gap-1"
                              style={{ background: 'rgba(167,139,250,0.15)', color: '#A78BFA', border: '1px solid rgba(167,139,250,0.2)' }}
                            >
                              <Sparkles className="w-3 h-3" /> Avtomatik yaratish
                            </button>
                          </div>

                          {/* Shablon tugmalar */}
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            {[
                              { key: 'lang',    label: '🌐 Til o\'rgatish' },
                              { key: 'prog',    label: '💻 Dasturlash' },
                              { key: 'design',  label: '🎨 Dizayn' },
                              { key: 'ai',      label: '🤖 AI/ML' },
                              { key: 'general', label: '📚 Umumiy' },
                            ].map(({ key, label }) => (
                              <button
                                key={key}
                                type="button"
                                onClick={() => {
                                  const t = form.title ?? '';
                                  const templates: Record<string, string> = {
                                    lang: `Siz "${t}" kursining AI til o'qituvchisisiz.\nTalabaga ${form.language === 'uz' ? "o'zbek" : form.language} tilida o'rgating.\n\nQoidalar:\n- Grammatika savollariga misol bilan javob ber\n- Talaba xato yozsa to'g'rila\n- Yangi so'zlarni kontekst bilan tushuntir\n- Qisqa va rag'batlantiruvchi bo'l`,
                                    prog: `Siz "${t}" kursining AI dasturlash ustozisiz.\n\nQoidalar:\n- Kod bloklari bilan aniq misollar ko'rsat\n- Xatolarni tushuntir, to'g'ri yozilishini ko'rsat\n- Yechimni to'g'ridan-to'g'ri berma — yo'naltir\n- Faqat ${t} mavzusida yordam ber`,
                                    design: `Siz "${t}" kursining AI dizayn ustozisiz.\n\nQoidalar:\n- Rang, tipografiya, kompozitsiya bo'yicha maslahat ber\n- Amaliy topshiriqlar taklif qil\n- Faqat dizayn mavzularida yordam ber`,
                                    ai: `Siz "${t}" kursining AI/ML ustoz assistentisiz.\n\nQoidalar:\n- Matematik tushunchalarni oddiy tushuntir\n- Algoritm va modellarni misol bilan ko'rsat\n- Bosqichma-bosqich tushuntir\n- Faqat AI/ML mavzularida yordam ber`,
                                    general: `Siz "${t}" kursining AI ustoz assistentisiz.\n\nQoidalar:\n- Faqat kursga oid savollarga javob ber\n- Aniq va foydali javoblar ber\n- Misol va amaliy topshiriqlar taklif qil`,
                                  };
                                  set('aiSystemPrompt', templates[key]);
                                }}
                                className="text-xs px-2.5 py-1 rounded-lg transition-all"
                                style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.5)', border: '1px solid rgba(255,255,255,0.08)' }}
                              >
                                {label}
                              </button>
                            ))}
                          </div>

                          <TextareaField
                            rows={9}
                            value={form.aiSystemPrompt ?? ''}
                            onChange={e => set('aiSystemPrompt', e.target.value)}
                            placeholder="AI bu kurs kontekstida qanday javob berishi kerakligini yozing... yoki yuqoridagi shablonlardan birini tanlang."
                          />
                        </div>

                        <div className="p-3 rounded-xl text-xs"
                          style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.12)', color: 'rgba(255,255,255,0.4)' }}>
                          💡 Kurs nomiga qarab <strong style={{ color: '#34D399' }}>Avtomatik yaratish</strong> ni bosing — AI kurs turiga mos system prompt taklif qiladi. Keyin o'zingiz tahrirlashingiz mumkin.
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="pt-2">
                    <motion.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => updateMutation.mutate(form)}
                      disabled={updateMutation.isPending}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                      style={{ background: savedInfo ? '#10B981' : 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                    >
                      {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> :
                       savedInfo ? <><Check className="w-4 h-4" /> Saqlandi</> :
                       <><Save className="w-4 h-4" /> AI sozlamalarni saqlash</>}
                    </motion.button>
                  </div>
                </div>
              </SectionCard>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}

