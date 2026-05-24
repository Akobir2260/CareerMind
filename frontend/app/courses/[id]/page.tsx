'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Star, Users, Clock, ChevronDown, CheckCircle2, Play, Lock,
  Bot, Award, Loader2, BookOpen, Zap, ChevronRight, Globe,
  BarChart3, GraduationCap, MessageSquare, Send,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../../../lib/store';
import { formatPrice, formatDuration, levelLabel } from '../../../lib/utils';
import api from '../../../lib/api';
import Navbar from '../../../components/layout/navbar';
import { Skeleton } from '../../../components/ui/skeleton';

const LEVEL_STYLE: Record<string, { bg: string; color: string }> = {
  BEGINNER:     { bg: 'rgba(16,185,129,0.2)',  color: '#34d399' },
  INTERMEDIATE: { bg: 'rgba(245,158,11,0.2)',  color: '#fbbf24' },
  ADVANCED:     { bg: 'rgba(239,68,68,0.2)',   color: '#f87171' },
};

const fadeUp  = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };

function StarRating({
  value, onChange, readonly = false,
}: { value: number; onChange?: (v: number) => void; readonly?: boolean }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(n)}
          onMouseEnter={() => !readonly && setHovered(n)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={readonly ? 'cursor-default' : 'cursor-pointer transition-transform hover:scale-110'}
        >
          <Star
            className="w-5 h-5"
            style={{
              fill: n <= display ? '#F59E0B' : 'transparent',
              color: n <= display ? '#F59E0B' : 'var(--text-muted)',
            }}
          />
        </button>
      ))}
    </div>
  );
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [openModules, setOpenModules] = useState<Set<string>>(new Set());
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingComment, setRatingComment] = useState('');

  const { data: course, isLoading } = useQuery({
    queryKey: ['course', id],
    queryFn: () => api.get(`/courses/${id}`).then(r => r.data),
  });

  const { data: enrollCheck } = useQuery({
    queryKey: ['enroll-check', id],
    queryFn: () => api.get(`/courses/${id}/enroll-check`).then(r => r.data),
    enabled: !!user,
  });

  const payMutation = useMutation({
    mutationFn: () => api.post('/payments/initiate', { courseId: id, provider: 'UZUM' }),
    onSuccess: res => { window.location.href = res.data.checkoutUrl; },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Xato yuz berdi'),
  });

  const { data: ratingsData } = useQuery({
    queryKey: ['ratings', id],
    queryFn: () => api.get(`/courses/${id}/ratings?limit=10`).then(r => r.data),
  });

  const ratingMutation = useMutation({
    mutationFn: () => api.post(`/courses/${id}/ratings`, { score: ratingScore, comment: ratingComment }),
    onSuccess: () => {
      toast.success('Reyting qo\'shildi');
      setRatingScore(0);
      setRatingComment('');
      queryClient.invalidateQueries({ queryKey: ['ratings', id] });
      queryClient.invalidateQueries({ queryKey: ['course', id] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Xato yuz berdi'),
  });

  const toggleModule = (mid: string) =>
    setOpenModules(prev => {
      const next = new Set(prev);
      next.has(mid) ? next.delete(mid) : next.add(mid);
      return next;
    });

  /* ── Loading ── */
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg)]">
        <Navbar />
        <div className="mx-auto max-w-7xl px-4 py-10 space-y-6">
          <Skeleton className="h-64 rounded-3xl" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-40 rounded-3xl" />
              <Skeleton className="h-60 rounded-3xl" />
            </div>
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!course) return null;

  const isEnrolled   = enrollCheck?.isEnrolled;
  const firstLesson  = course.modules?.[0]?.lessons?.[0];
  const totalLessons = course.modules?.reduce((s: number, m: any) => s + (m.lessons?.length ?? 0), 0) ?? 0;
  const discount     = course.discountPrice && course.discountPrice < course.price;
  const discountPct  = discount
    ? Math.round((1 - course.discountPrice / course.price) * 100)
    : 0;
  const lvStyle      = LEVEL_STYLE[course.level] ?? { bg: 'rgba(108,43,217,0.2)', color: '#a78bfa' };
  const isFree       = (course.discountPrice ?? course.price) === 0;
  const initials     = course.instructor?.fullName?.[0]?.toUpperCase() ?? 'U';

  const LEARN_ITEMS = [
    "Asosiy so'z va iboralar",
    'Grammatika asoslari',
    "Jonli muloqot ko'nikmalari",
    'AI bilan amaliyot',
    "Tinglash va tushunish malakasi",
    'Til sertifikati',
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      {/* ── Hero banner ───────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-[var(--border)]"
        style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1a0a2e 60%, #0a1535 100%)' }}>

        {/* Orbs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full opacity-15 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute top-0 right-0 w-80 h-80 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #F59E0B, transparent)' }} />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          {/* Breadcrumb */}
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex items-center gap-1.5 text-xs text-purple-300/50 mb-6"
          >
            <Link href="/" className="hover:text-purple-300 transition-colors">Bosh sahifa</Link>
            <ChevronRight className="w-3 h-3" />
            <Link href="/courses" className="hover:text-purple-300 transition-colors">Kurslar</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-purple-300/70 truncate max-w-[200px]">{course.title}</span>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left: course info */}
            <motion.div
              variants={stagger} initial="hidden" animate="show"
              className="lg:col-span-2 space-y-5"
            >
              {/* Badges row */}
              <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2">
                {course.category?.name && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold"
                    style={{ background: 'rgba(108,43,217,0.25)', color: '#c4b5fd' }}>
                    {course.category.name}
                  </span>
                )}
                <span className="px-3 py-1 rounded-full text-xs font-semibold"
                  style={{ background: lvStyle.bg, color: lvStyle.color }}>
                  {levelLabel(course.level)}
                </span>
                {course.aiEnabled && (
                  <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold"
                    style={{ background: 'rgba(108,43,217,0.3)', color: '#e9d5ff' }}>
                    <Zap className="w-3 h-3" /> AI yordamchi
                  </span>
                )}
              </motion.div>

              {/* Title */}
              <motion.h1 variants={fadeUp}
                className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                {course.title}
              </motion.h1>

              {/* Short description */}
              <motion.p variants={fadeUp} className="text-purple-200/70 text-base leading-relaxed">
                {course.shortDescription}
              </motion.p>

              {/* Stats */}
              <motion.div variants={fadeUp}
                className="flex flex-wrap items-center gap-5 text-sm text-purple-200/60">
                {course.ratingAvg > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <strong className="text-yellow-400">{Number(course.ratingAvg).toFixed(1)}</strong>
                    <span className="text-purple-300/40 text-xs">reyting</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  {course.studentsCount.toLocaleString()} talaba
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {formatDuration(course.durationMinutes)}
                </span>
                <span className="flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  {totalLessons} dars
                </span>
                {course.language && (
                  <span className="flex items-center gap-1.5">
                    <Globe className="w-4 h-4" />
                    {course.language}
                  </span>
                )}
              </motion.div>

              {/* Instructor */}
              <motion.div variants={fadeUp} className="flex items-center gap-3 pt-1">
                {course.instructor?.avatarUrl ? (
                  <img src={course.instructor.avatarUrl} alt=""
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-white/10" />
                ) : (
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ring-2 ring-white/10"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                    {initials}
                  </div>
                )}
                <div>
                  <p className="text-[10px] text-purple-300/50 uppercase tracking-wider">Ustoz</p>
                  <p className="text-sm font-semibold text-white">{course.instructor?.fullName}</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Right: mobile sidebar preview (hidden on lg — shown in main below) */}
            <div className="hidden lg:block" />
          </div>
        </div>
      </div>

      {/* ── Main content ─────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

          {/* Left main content */}
          <motion.div
            variants={stagger} initial="hidden" animate="show"
            className="lg:col-span-2 space-y-6"
          >
            {/* What you'll learn */}
            <motion.div variants={fadeUp}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #10B981, #2563EB)' }}>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                </div>
                <h2 className="font-bold text-[var(--text-primary)]">Bu kursdan nima o'rganasiz</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEARN_ITEMS.map((item, i) => (
                  <motion.div
                    key={item}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.06 }}
                    className="flex items-start gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-[var(--text-secondary)]">{item}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Description */}
            {course.description && (
              <motion.div variants={fadeUp}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                    <BookOpen className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="font-bold text-[var(--text-primary)]">Kurs haqida</h2>
                </div>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {course.description}
                </p>
              </motion.div>
            )}

            {/* Curriculum */}
            <motion.div variants={fadeUp}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)' }}>
                  <BarChart3 className="w-4 h-4 text-white" />
                </div>
                <h2 className="font-bold text-[var(--text-primary)]">
                  O'quv dasturi
                </h2>
                <span className="ml-1 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                  style={{ background: 'rgba(108,43,217,0.15)', color: '#a78bfa' }}>
                  {totalLessons} dars · {course.modules?.length ?? 0} modul
                </span>
              </div>

              <div className="space-y-2">
                {course.modules?.map((mod: any, modIdx: number) => {
                  const isOpen = openModules.has(mod.id);
                  const freeLessons = mod.lessons?.filter((l: any) => l.isFreePreview).length ?? 0;
                  return (
                    <div key={mod.id}
                      className="rounded-2xl border border-[var(--border)] overflow-hidden transition-all"
                      style={{ background: 'var(--surface)' }}>
                      <button
                        onClick={() => toggleModule(mod.id)}
                        className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/4 transition-colors"
                      >
                        <div className="flex items-center gap-3 text-left">
                          <div className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                            style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                            {modIdx + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-sm text-[var(--text-primary)]">{mod.title}</p>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">
                              {mod.lessons?.length} dars
                              {freeLessons > 0 && ` · ${freeLessons} ta bepul`}
                            </p>
                          </div>
                        </div>
                        <motion.div
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <ChevronDown className="w-4 h-4 text-[var(--text-muted)]" />
                        </motion.div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="content"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            style={{ overflow: 'hidden' }}
                          >
                            <div className="divide-y divide-[var(--border)] border-t border-[var(--border)]"
                              style={{ background: 'var(--bg)' }}>
                              {mod.lessons?.map((lesson: any, lessonIdx: number) => (
                                <div key={lesson.id}
                                  className="flex items-center gap-3 px-5 py-3 hover:bg-white/3 transition-colors">
                                  <span className="text-xs text-[var(--text-muted)] w-5 text-center flex-shrink-0">
                                    {lessonIdx + 1}
                                  </span>
                                  {lesson.isFreePreview
                                    ? <Play className="w-3.5 h-3.5 text-[#10B981] flex-shrink-0" />
                                    : <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
                                  }
                                  <span className="flex-1 text-sm text-[var(--text-secondary)] truncate">
                                    {lesson.title}
                                  </span>
                                  <div className="flex items-center gap-3 flex-shrink-0">
                                    {lesson.isFreePreview && (
                                      <Link href={`/learn/${id}/${lesson.id}`}
                                        className="text-[11px] px-2 py-0.5 rounded-full font-semibold transition-colors"
                                        style={{ background: 'rgba(16,185,129,0.15)', color: '#34d399' }}>
                                        Bepul
                                      </Link>
                                    )}
                                    {lesson.videoDurationSec && (
                                      <span className="text-xs text-[var(--text-muted)]">
                                        {Math.round(lesson.videoDurationSec / 60)} min
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
            {/* Ratings section */}
            <motion.div variants={fadeUp} className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)' }}>
                  <Star className="w-4 h-4 text-white" />
                </div>
                <h2 className="font-bold text-[var(--text-primary)]">Reytinglar va sharhlar</h2>
                {course.ratingAvg > 0 && (
                  <span className="ml-1 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                    style={{ background: 'rgba(245,158,11,0.15)', color: '#fbbf24' }}>
                    {Number(course.ratingAvg).toFixed(1)} / 5
                  </span>
                )}
              </div>

              {/* Reyting qo'shish formi — faqat enrolled uchun */}
              {user && isEnrolled && (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
                  <p className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                    Kursni baholang
                  </p>
                  <div className="flex items-center gap-3 mb-3">
                    <StarRating value={ratingScore} onChange={setRatingScore} />
                    {ratingScore > 0 && (
                      <span className="text-sm text-[var(--text-muted)]">
                        {['', 'Juda yomon', 'Yomon', 'O\'rtacha', 'Yaxshi', 'A\'lo'][ratingScore]}
                      </span>
                    )}
                  </div>
                  <textarea
                    value={ratingComment}
                    onChange={e => setRatingComment(e.target.value)}
                    placeholder="Izoh (ixtiyoriy)..."
                    maxLength={500}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl text-sm text-white outline-none resize-none transition-all"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'rgba(108,43,217,0.8)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
                  />
                  <div className="flex items-center justify-between mt-3">
                    <span className="text-xs text-[var(--text-muted)]">{ratingComment.length}/500</span>
                    <motion.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => ratingMutation.mutate()}
                      disabled={ratingScore === 0 || ratingMutation.isPending}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
                      style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                    >
                      {ratingMutation.isPending
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Send className="w-4 h-4" />}
                      Yuborish
                    </motion.button>
                  </div>
                </div>
              )}

              {/* Reytinglar ro'yxati */}
              <div className="space-y-3">
                {ratingsData?.items?.length === 0 && (
                  <p className="text-sm text-[var(--text-muted)] py-4 text-center">
                    Hali reytinglar yo'q
                  </p>
                )}
                {ratingsData?.items?.map((r: any) => (
                  <div key={r.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <div className="flex items-center gap-3 mb-2">
                      {r.user?.avatarUrl ? (
                        <img src={r.user.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                          style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                          {r.user?.fullName?.[0]?.toUpperCase() ?? 'U'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {r.user?.fullName}
                        </p>
                        <div className="flex items-center gap-2">
                          <StarRating value={r.score} readonly />
                          <span className="text-xs text-[var(--text-muted)]">
                            {new Date(r.createdAt).toLocaleDateString('uz-UZ')}
                          </span>
                        </div>
                      </div>
                    </div>
                    {r.comment && (
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        {r.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>

          </motion.div>

          {/* ── Sticky sidebar ─────────────────────────────────────────── */}
          <div className="lg:sticky lg:top-20">
            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
              style={{ boxShadow: '0 16px 60px rgba(108,43,217,0.15)' }}
            >
              {/* Thumbnail */}
              <div className="relative aspect-video overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #1A1A2E, #16213E)' }}>
                {course.thumbnailUrl ? (
                  <img src={course.thumbnailUrl} alt={course.title}
                    className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <GraduationCap className="w-12 h-12 text-white/20" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                  <div className="w-14 h-14 rounded-full flex items-center justify-center"
                    style={{ background: 'rgba(108,43,217,0.9)' }}>
                    <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Price */}
                {!isEnrolled && (
                  <div className="flex items-end gap-3">
                    <span className={`text-3xl font-bold ${isFree ? 'text-[#10B981]' : 'text-[var(--text-primary)]'}`}>
                      {formatPrice(course.discountPrice ?? course.price)}
                    </span>
                    {discount && (
                      <>
                        <span className="text-sm text-[var(--text-muted)] line-through mb-1">
                          {formatPrice(course.price)}
                        </span>
                        <span className="mb-1 px-2 py-0.5 rounded-lg text-xs font-bold text-white"
                          style={{ background: '#EF4444' }}>
                          -{discountPct}%
                        </span>
                      </>
                    )}
                  </div>
                )}

                {/* CTA buttons */}
                <div className="space-y-2">
                  {isEnrolled ? (
                    <Link href={firstLesson ? `/learn/${id}/${firstLesson.id}` : '#'}>
                      <motion.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-white text-sm"
                        style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
                      >
                        <Play className="w-4 h-4 fill-white" /> Davom etish
                      </motion.button>
                    </Link>
                  ) : user ? (
                    <motion.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => payMutation.mutate()}
                      disabled={payMutation.isPending}
                      className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-white text-sm disabled:opacity-70"
                      style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                    >
                      {payMutation.isPending
                        ? <><Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda...</>
                        : isFree ? <><Play className="w-4 h-4 fill-white" /> Bepul boshlash</>
                          : 'Uzum orqali sotib olish'}
                    </motion.button>
                  ) : (
                    <Link href="/auth/login">
                      <motion.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                        className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-white text-sm"
                        style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                      >
                        Kirish va sotib olish
                      </motion.button>
                    </Link>
                  )}

                  {/* Free preview */}
                  {!isEnrolled && firstLesson?.isFreePreview && (
                    <Link href={`/learn/${id}/${firstLesson.id}`}>
                      <motion.button
                        whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                        className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold border transition-colors"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                      >
                        <Play className="w-3.5 h-3.5" /> Bepul ko'rish
                      </motion.button>
                    </Link>
                  )}
                </div>

                {/* Divider */}
                <div className="h-px bg-[var(--border)]" />

                {/* Features */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                    Kursga kiradi
                  </p>
                  {[
                    { icon: <Clock className="w-4 h-4" />,   label: `${formatDuration(course.durationMinutes)} video`,   color: '#6C2BD9' },
                    { icon: <BookOpen className="w-4 h-4" />, label: `${totalLessons} ta dars`,                           color: '#2563EB' },
                    { icon: <Award className="w-4 h-4" />,    label: 'Sertifikat',                                        color: '#F59E0B' },
                    ...(course.aiEnabled
                      ? [{ icon: <Bot className="w-4 h-4" />, label: 'AI yordamchi',                                     color: '#10B981' }]
                      : []),
                  ].map((f, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: `${f.color}18`, color: f.color }}>
                        {f.icon}
                      </div>
                      {f.label}
                    </div>
                  ))}
                </div>

                {/* Guarantee */}
                {!isEnrolled && !isFree && (
                  <div className="flex items-center gap-2 py-3 px-4 rounded-2xl text-xs text-[var(--text-muted)]"
                    style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                    30 kunlik qaytarish kafolati
                  </div>
                )}
              </div>
            </motion.div>
          </div>

        </div>
      </div>
    </div>
  );
}
