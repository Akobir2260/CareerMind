'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft, ChevronRight, CheckCircle2, ChevronDown, ChevronUp,
  Bot, BookOpen, Lock, Menu, X, StickyNote, Keyboard, CheckCheck,
  Clock, Paperclip, Play,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../../../../lib/store';
import api from '../../../../lib/api';
import YouTubePlayer from '../../../../components/player/youtube-player';
import AiChatPanel from '../../../../components/ai-chat/ai-chat-panel';
import VideoGuard from '../../../../components/player/video-guard';
import AutoNextBanner from '../../../../components/player/auto-next-banner';
import CompletionModal from '../../../../components/player/completion-modal';
import { cn } from '../../../../lib/utils';

type SidebarTab = 'lessons' | 'notes';

/* ── Notes ─────────────────────────────────────────────────────────────── */
function useNotes(lessonId: string) {
  const key = `notes_${lessonId}`;
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setNotes(localStorage.getItem(key) ?? '');
    setSaved(true);
  }, [lessonId]);

  const onChange = (val: string) => {
    setNotes(val);
    setSaved(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      localStorage.setItem(key, val);
      setSaved(true);
    }, 800);
  };

  return { notes, onChange, saved };
}

/* ── Shortcuts dialog ───────────────────────────────────────────────────── */
function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const shortcuts = [
    { keys: 'Space',      desc: 'Play / Pause' },
    { keys: '→ / ←',     desc: '10 sekund oldinga / orqaga' },
    { keys: 'Shift + →', desc: 'Keyingi dars' },
    { keys: 'Shift + ←', desc: 'Oldingi dars' },
    { keys: 'Shift + A', desc: 'AI panlini ochish' },
    { keys: 'N',         desc: 'Yozuvlar panlini ochish' },
    { keys: 'Esc',       desc: 'Yopish' },
  ];
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className="w-full max-w-sm rounded-2xl border border-white/10 p-6"
        style={{ background: '#1a1a2e' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-bold text-white flex items-center gap-2 text-sm">
            <Keyboard className="w-4 h-4 text-[#a78bfa]" /> Klaviatura yorliqlari
          </h3>
          <button onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-2.5">
          {shortcuts.map(s => (
            <div key={s.keys} className="flex items-center justify-between gap-4">
              <kbd className="px-2.5 py-1.5 rounded-lg text-xs font-mono text-purple-200 flex-shrink-0"
                style={{ background: 'rgba(108,43,217,0.2)', border: '1px solid rgba(108,43,217,0.3)' }}>
                {s.keys}
              </kbd>
              <span className="text-xs text-gray-400 text-right">{s.desc}</span>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Module section (sidebar) ───────────────────────────────────────────── */
function ModuleSection({ module, currentLessonId, courseId, progressMap, moduleIndex }: {
  module: any; currentLessonId: string; courseId: string;
  progressMap: Set<string>; moduleIndex: number;
}) {
  const hasActive = module.lessons?.some((l: any) => l.id === currentLessonId);
  const [open, setOpen] = useState(hasActive ?? true);
  const doneCount = module.lessons?.filter((l: any) => progressMap.has(l.id)).length ?? 0;
  const total = module.lessons?.length ?? 0;

  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-white/5 transition-colors text-left group"
      >
        <div className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
          {moduleIndex + 1}
        </div>
        <span className="text-xs font-semibold text-[var(--text-secondary)] flex-1 truncate pr-1">
          {module.title}
        </span>
        <span className="text-[10px] text-[var(--text-muted)] flex-shrink-0 mr-1">
          {doneCount}/{total}
        </span>
        <motion.div animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="w-3 h-3 text-[var(--text-muted)] flex-shrink-0" />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div className="ml-2 space-y-0.5 pb-1">
              {module.lessons?.map((lesson: any) => {
                const isActive = lesson.id === currentLessonId;
                const isDone   = progressMap.has(lesson.id);
                return (
                  <Link key={lesson.id} href={`/learn/${courseId}/${lesson.id}`}>
                    <div className={cn(
                      'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all',
                      isActive
                        ? 'font-medium border-l-2'
                        : 'text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-primary)]',
                    )}
                      style={isActive ? {
                        background: 'rgba(108,43,217,0.15)',
                        borderLeftColor: '#6C2BD9',
                        color: '#c4b5fd',
                      } : {}}
                    >
                      <span className="flex-shrink-0">
                        {isDone
                          ? <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                          : <span className={cn(
                              'w-3.5 h-3.5 rounded-full border flex-shrink-0 inline-flex items-center justify-center',
                              isActive
                                ? 'border-[#6C2BD9]'
                                : 'border-[var(--border)]',
                            )}>
                              {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#6C2BD9]" />}
                            </span>
                        }
                      </span>
                      <span className="line-clamp-2 flex-1 leading-snug">{lesson.title}</span>
                      {lesson.isFreePreview && !isDone && (
                        <span className="text-[9px] text-[#10B981] flex-shrink-0 font-semibold">Bepul</span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main page
═══════════════════════════════════════════════════════════════════════════ */
export default function LearnPage() {
  const { courseId, lessonId } = useParams<{ courseId: string; lessonId: string }>();
  const { user }  = useAuthStore();
  const router    = useRouter();
  const qc        = useQueryClient();

  const [chatOpen,        setChatOpen]        = useState(false);
  const [sidebarOpen,     setSidebarOpen]     = useState(true);
  const [mobileSidebar,   setMobileSidebar]   = useState(false);
  const [sidebarTab,      setSidebarTab]      = useState<SidebarTab>('lessons');
  const [showShortcuts,   setShowShortcuts]   = useState(false);
  const [autoNext,        setAutoNext]        = useState(false);
  const [showCompletion,  setShowCompletion]  = useState(false);
  const completionShownRef = useRef(false);

  const { notes, onChange: onNotes, saved: notesSaved } = useNotes(lessonId);

  useEffect(() => { if (!user) router.push('/auth/login'); }, [user, router]);
  useEffect(() => { setAutoNext(false); }, [lessonId]);

  const { data: enrollment } = useQuery({
    queryKey: ['enrollment', courseId],
    queryFn:  () => api.get(`/enrollments/${courseId}`).then(r => r.data),
    enabled:  !!user,
  });

  const { data: lesson, isLoading } = useQuery({
    queryKey: ['lesson', lessonId],
    queryFn:  () => api.get(`/courses/lessons/${lessonId}`).then(r => r.data),
    enabled:  !!lessonId,
  });

  const progressMutation = useMutation({
    mutationFn: (pct: number) =>
      api.post(`/enrollments/${courseId}/lessons/${lessonId}/progress`, { watchedPercent: pct }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['enrollment', courseId] }),
  });

  const markDoneMutation = useMutation({
    mutationFn: () =>
      api.post(`/enrollments/${courseId}/lessons/${lessonId}/progress`, { watchedPercent: 100 }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['enrollment', courseId] });
      toast.success('Dars tugatildi ✓');
    },
  });

  const handleProgress = useCallback((pct: number) => progressMutation.mutate(pct), [progressMutation]);
  const handleComplete = useCallback(() => { progressMutation.mutate(100); }, [progressMutation]);

  /* Flat lesson list */
  const allLessons: any[] = [];
  enrollment?.course?.modules?.forEach((m: any) =>
    m.lessons?.forEach((l: any) => allLessons.push({ ...l, moduleTitle: m.title })),
  );
  const currentIdx = allLessons.findIndex(l => l.id === lessonId);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson = currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  const handleEnded = useCallback(() => { if (nextLesson) setAutoNext(true); }, [nextLesson]);

  /* Progress map */
  const progressMap = new Set<string>(
    enrollment?.course?.modules
      ?.flatMap((m: any) => m.lessons ?? [])
      .filter((l: any) => l.lessonProgress?.[0]?.isCompleted)
      .map((l: any) => l.id as string) ?? [],
  );

  const course          = enrollment?.course;
  const aiEnabled       = course?.aiEnabled;
  const progressPercent = enrollment?.enrollment?.progressPercent ?? 0;
  const isDone          = progressMap.has(lessonId);

  useEffect(() => {
    if (progressPercent >= 100 && !completionShownRef.current && enrollment?.enrollment) {
      completionShownRef.current = true;
      setTimeout(() => setShowCompletion(true), 800);
    }
  }, [progressPercent]);

  /* Keyboard shortcuts */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        setShowShortcuts(false); setShowCompletion(false);
        setAutoNext(false); setChatOpen(false);
        return;
      }
      if (e.shiftKey && e.key === 'ArrowRight' && nextLesson) {
        router.push(`/learn/${courseId}/${nextLesson.id}`); return;
      }
      if (e.shiftKey && e.key === 'ArrowLeft' && prevLesson) {
        router.push(`/learn/${courseId}/${prevLesson.id}`); return;
      }
      if (e.shiftKey && e.key.toLowerCase() === 'a') { setChatOpen(v => !v); return; }
      if (e.key.toLowerCase() === 'n') { setSidebarTab('notes'); setSidebarOpen(true); return; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nextLesson, prevLesson, courseId, router]);

  /* ── Sidebar JSX ── */
  const sidebar = (
    <div className="flex flex-col h-full" style={{ background: '#0F0F1A' }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b flex-shrink-0"
        style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <Link href={`/courses/${courseId}`}
          className="flex items-center gap-1.5 text-xs text-purple-300/40 hover:text-purple-300 mb-3 transition-colors">
          <ChevronLeft className="w-3 h-3" /> Kursga qaytish
        </Link>
        <p className="font-semibold text-sm text-white line-clamp-2 mb-3 leading-snug">
          {course?.title}
        </p>
        {/* Progress */}
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-gray-500">Kurs progressi</span>
            <span className="font-semibold"
              style={{ color: progressPercent >= 100 ? '#10B981' : '#a78bfa' }}>
              {Math.round(progressPercent)}%
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.08)' }}>
            <motion.div
              className="h-full rounded-full"
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.6 }}
              style={{ background: progressPercent >= 100 ? '#10B981' : 'linear-gradient(90deg, #6C2BD9, #2563EB)' }}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        {(['lessons', 'notes'] as SidebarTab[]).map(tab => (
          <button key={tab} onClick={() => setSidebarTab(tab)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-all relative">
            {sidebarTab === tab && (
              <motion.div layoutId="sidebar-tab-underline"
                className="absolute bottom-0 left-0 right-0 h-0.5"
                style={{ background: '#6C2BD9' }} />
            )}
            <span style={{ color: sidebarTab === tab ? '#a78bfa' : '#6B7280' }}>
              {tab === 'lessons'
                ? <BookOpen className="w-3.5 h-3.5" />
                : <StickyNote className="w-3.5 h-3.5" />
              }
            </span>
            <span style={{ color: sidebarTab === tab ? '#a78bfa' : '#6B7280' }}>
              {tab === 'lessons' ? 'Darslar' : 'Yozuvlar'}
            </span>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {sidebarTab === 'lessons' ? (
          <div className="p-2 pt-3">
            {course?.modules?.map((mod: any, i: number) => (
              <ModuleSection
                key={mod.id} module={mod}
                currentLessonId={lessonId} courseId={courseId}
                progressMap={progressMap} moduleIndex={i}
              />
            ))}
          </div>
        ) : (
          <div className="p-4 flex flex-col h-full gap-2">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">Bu darsga oid yozuvlar</p>
              <span className="text-[10px] font-semibold transition-colors"
                style={{ color: notesSaved ? '#10B981' : '#6B7280' }}>
                {notesSaved ? '✓ Saqlandi' : 'Saqlanmoqda...'}
              </span>
            </div>
            <textarea
              value={notes}
              onChange={e => onNotes(e.target.value)}
              placeholder="Bu yerga yozib boring..."
              className="flex-1 min-h-[240px] resize-none rounded-xl p-3 text-sm text-gray-200 placeholder:text-gray-600 outline-none transition-all"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
              onFocus={e => (e.target.style.borderColor = 'rgba(108,43,217,0.6)')}
              onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.08)')}
            />
            {notes && (
              <button onClick={() => onNotes('')}
                className="text-xs text-red-400/60 hover:text-red-400 text-left transition-colors">
                Tozalash
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <VideoGuard userEmail={user?.email} userId={user?.id}>
      <div className="flex h-screen overflow-hidden" style={{ background: '#0F0F1A', fontFamily: 'var(--font-sans)' }}>

        {/* ── Desktop sidebar ──────────────────────────────────────── */}
        <aside className={cn(
          'hidden md:flex flex-col flex-shrink-0 transition-all duration-300 overflow-hidden',
          sidebarOpen ? 'w-72' : 'w-0',
        )} style={{ borderRight: '1px solid rgba(255,255,255,0.06)' }}>
          {sidebar}
        </aside>

        {/* ── Mobile sidebar drawer ────────────────────────────────── */}
        <AnimatePresence>
          {mobileSidebar && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 z-40 flex"
            >
              <div className="absolute inset-0 bg-black/70" onClick={() => setMobileSidebar(false)} />
              <motion.div
                initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="relative w-72 flex flex-col h-full z-10"
                style={{ borderRight: '1px solid rgba(255,255,255,0.08)' }}
              >
                {sidebar}
              </motion.div>
              <button
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff' }}
                onClick={() => setMobileSidebar(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Main ─────────────────────────────────────────────────── */}
        <main className="flex-1 flex flex-col overflow-hidden min-w-0">

          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-2.5 flex-shrink-0 gap-2"
            style={{ background: '#0F0F1A', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>

            {/* Left */}
            <div className="flex items-center gap-2 min-w-0">
              <button onClick={() => setMobileSidebar(true)}
                className="md:hidden p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/8 transition-colors">
                <Menu className="w-4 h-4" />
              </button>
              <button onClick={() => setSidebarOpen(v => !v)}
                className="hidden md:flex p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/8 transition-colors"
                title="Darslar paneli">
                <BookOpen className="w-4 h-4" />
              </button>
              <div className="hidden sm:flex items-center gap-1.5 text-xs min-w-0">
                <span className="text-gray-600 truncate max-w-[120px]">{course?.title}</span>
                <ChevronRight className="w-3 h-3 text-gray-700 flex-shrink-0" />
                <span className="text-gray-300 font-medium truncate max-w-[180px]">
                  {lesson?.title ?? '...'}
                </span>
              </div>
            </div>

            {/* Center */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {/* Prev */}
              {prevLesson ? (
                <Link href={`/learn/${courseId}/${prevLesson.id}`}>
                  <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-gray-500 hover:text-white hover:bg-white/8 transition-colors">
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Oldingi</span>
                  </button>
                </Link>
              ) : (
                <button disabled className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-gray-700 cursor-not-allowed">
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Oldingi</span>
                </button>
              )}

              {/* Mark done */}
              <button
                onClick={() => markDoneMutation.mutate()}
                disabled={markDoneMutation.isPending || isDone}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={isDone
                  ? { background: 'rgba(16,185,129,0.15)', color: '#10B981' }
                  : { color: '#6B7280' }
                }
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isDone ? 'Bajarildi' : 'Bajarildi deb belgilash'}
                </span>
              </button>

              {/* Next */}
              {nextLesson ? (
                <Link href={`/learn/${courseId}/${nextLesson.id}`}>
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-colors"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                  >
                    <span className="hidden sm:inline">Keyingi</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </motion.button>
                </Link>
              ) : (
                <button disabled className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-700 cursor-not-allowed">
                  <span className="hidden sm:inline">Keyingi</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Right */}
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button onClick={() => setShowShortcuts(true)}
                className="p-1.5 rounded-lg text-gray-600 hover:text-white hover:bg-white/8 transition-colors"
                title="Klaviatura yorliqlari">
                <Keyboard className="w-4 h-4" />
              </button>
              {aiEnabled && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setChatOpen(v => !v)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                  style={chatOpen
                    ? { background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', color: '#fff' }
                    : { color: '#9CA3AF' }
                  }
                >
                  <Bot className="w-4 h-4" />
                  <span className="hidden sm:inline">AI yordam</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* Content row */}
          <div className="flex flex-1 overflow-hidden">

            {/* Video + lesson info */}
            <div className="flex-1 overflow-y-auto"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}>
              <div className="p-4 sm:p-6 max-w-5xl mx-auto">

                {/* Player */}
                <div className="relative rounded-2xl overflow-hidden"
                  style={{ boxShadow: '0 8px 40px rgba(0,0,0,0.6)' }}>
                  {isLoading ? (
                    <div className="w-full aspect-video animate-pulse"
                      style={{ background: 'rgba(255,255,255,0.05)' }} />
                  ) : lesson?.youtubeVideoId ? (
                    <YouTubePlayer
                      videoId={lesson.youtubeVideoId}
                      onProgress={handleProgress}
                      onComplete={handleComplete}
                      onEnded={handleEnded}
                      userEmail={user?.email}
                      userId={user?.id}
                    />
                  ) : (
                    <div className="w-full aspect-video flex items-center justify-center"
                      style={{ background: 'rgba(255,255,255,0.03)' }}>
                      <div className="text-center">
                        <Lock className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                        <p className="text-sm text-gray-500">Bu dars faqat yozilganlarga</p>
                      </div>
                    </div>
                  )}
                  {autoNext && nextLesson && (
                    <AutoNextBanner
                      nextTitle={nextLesson.title}
                      onGo={() => router.push(`/learn/${courseId}/${nextLesson.id}`)}
                      onCancel={() => setAutoNext(false)}
                    />
                  )}
                </div>

                {/* Lesson meta */}
                {lesson && (
                  <div className="mt-6">
                    {/* Title + badges */}
                    <div className="flex flex-wrap items-start gap-3 mb-4">
                      <div className="flex-1 min-w-0">
                        <h1 className="text-xl font-bold text-white leading-snug mb-2">
                          {lesson.title}
                        </h1>
                        <div className="flex flex-wrap items-center gap-2">
                          {lesson.videoDurationSec && (
                            <span className="flex items-center gap-1.5 text-xs text-gray-500">
                              <Clock className="w-3.5 h-3.5" />
                              {Math.round(lesson.videoDurationSec / 60)} daqiqa
                            </span>
                          )}
                          <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
                            style={lesson.isFreePreview
                              ? { background: 'rgba(16,185,129,0.15)', color: '#34d399' }
                              : { background: 'rgba(255,255,255,0.06)', color: '#6B7280' }
                            }>
                            {lesson.isFreePreview ? 'Bepul ko\'rish' : 'Premium'}
                          </span>
                          {isDone && (
                            <span className="flex items-center gap-1 text-xs font-semibold"
                              style={{ color: '#10B981' }}>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Bajarildi
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quick mark done button */}
                      {!isDone && (
                        <motion.button
                          whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                          onClick={() => markDoneMutation.mutate()}
                          disabled={markDoneMutation.isPending}
                          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex-shrink-0"
                          style={{ background: 'rgba(16,185,129,0.15)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)' }}
                        >
                          <CheckCheck className="w-4 h-4" />
                          <span className="hidden sm:inline">Tugatdim</span>
                        </motion.button>
                      )}
                    </div>

                    {/* Description */}
                    {lesson.content && (
                      <div className="mb-6 pl-4 py-3 rounded-r-xl text-sm text-gray-400 leading-relaxed"
                        style={{ borderLeft: '3px solid rgba(108,43,217,0.5)', background: 'rgba(108,43,217,0.05)' }}>
                        {lesson.content}
                      </div>
                    )}

                    {/* Resources */}
                    {lesson.resources?.length > 0 && (
                      <div className="mb-6">
                        <div className="flex items-center gap-2 mb-3">
                          <Paperclip className="w-4 h-4 text-gray-500" />
                          <h3 className="text-sm font-semibold text-gray-300">Materiallar</h3>
                        </div>
                        <div className="space-y-2">
                          {lesson.resources.map((r: any, i: number) => (
                            <a key={i} href={r.url} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-3 p-3.5 rounded-xl transition-all group"
                              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
                              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,43,217,0.4)')}
                              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)')}
                            >
                              <span className="text-lg">
                                {r.type === 'pdf' ? '📄' : r.type === 'code' ? '💻' : '🔗'}
                              </span>
                              <span className="flex-1 text-sm text-gray-300 group-hover:text-white transition-colors truncate">
                                {r.name}
                              </span>
                              <span className="text-[10px] uppercase px-2 py-0.5 rounded font-semibold flex-shrink-0"
                                style={{ background: 'rgba(255,255,255,0.08)', color: '#6B7280' }}>
                                {r.type}
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Bottom navigation */}
                    <div className="flex items-center justify-between pt-6"
                      style={{ borderTop: '1px solid rgba(255,255,255,0.07)' }}>
                      {prevLesson ? (
                        <Link href={`/learn/${courseId}/${prevLesson.id}`}>
                          <motion.button
                            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm text-gray-400 transition-all"
                            style={{ border: '1px solid rgba(255,255,255,0.1)' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(108,43,217,0.4)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.1)')}
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span className="hidden sm:block line-clamp-1 max-w-[140px] text-left">
                              {prevLesson.title}
                            </span>
                            <span className="sm:hidden">Oldingi</span>
                          </motion.button>
                        </Link>
                      ) : <div />}

                      {nextLesson && (
                        <Link href={`/learn/${courseId}/${nextLesson.id}`}>
                          <motion.button
                            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
                            style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                          >
                            <span className="hidden sm:block line-clamp-1 max-w-[140px] text-right">
                              {nextLesson.title}
                            </span>
                            <span className="sm:hidden">Keyingi</span>
                            <ChevronRight className="w-4 h-4" />
                          </motion.button>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AI chat panel */}
            <AnimatePresence>
              {chatOpen && aiEnabled && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 340, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex-shrink-0 overflow-hidden xl:w-96"
                  style={{ borderLeft: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <AiChatPanel
                    courseId={courseId}
                    lessonTitle={lesson?.title}
                    onClose={() => setChatOpen(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>

        {/* ── Modals ───────────────────────────────────────────────── */}
        <AnimatePresence>
          {showShortcuts && <ShortcutsDialog onClose={() => setShowShortcuts(false)} />}
        </AnimatePresence>

        {showCompletion && course && (
          <CompletionModal
            courseTitle={course.title}
            courseId={courseId}
            onClose={() => setShowCompletion(false)}
          />
        )}
      </div>
    </VideoGuard>
  );
}
