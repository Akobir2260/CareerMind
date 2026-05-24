'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Play, CheckCircle2, BookOpen, Trophy, Clock,
  ArrowRight, Search, Filter, ChevronRight, Star,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../lib/store';
import { formatDuration } from '../../lib/utils';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';
import { Skeleton } from '../../components/ui/skeleton';

type Tab = 'all' | 'progress' | 'completed';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function MyCoursesPage() {
  const { user } = useAuthStore();
  const router   = useRouter();
  const [tab, setTab]       = useState<Tab>('all');
  const [search, setSearch] = useState('');

  useEffect(() => { if (!user) router.push('/auth/login'); }, [user, router]);

  const { data: enrollments, isLoading } = useQuery({
    queryKey: ['enrollments'],
    queryFn:  () => api.get('/enrollments/my').then((r) => r.data),
    enabled:  !!user,
  });

  const inProgress = enrollments?.filter((e: any) => e.progressPercent < 100)  ?? [];
  const completed  = enrollments?.filter((e: any) => e.progressPercent >= 100) ?? [];

  const filtered = (enrollments ?? []).filter((e: any) => {
    const matchTab =
      tab === 'all'       ? true :
      tab === 'progress'  ? e.progressPercent < 100 :
                            e.progressPercent >= 100;
    const matchSearch = !search ||
      e.course.title.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'all',       label: 'Barchasi',      count: enrollments?.length ?? 0 },
    { key: 'progress',  label: 'Davom etayotgan', count: inProgress.length },
    { key: 'completed', label: 'Yakunlangan',   count: completed.length },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Header ────────────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Mening kurslarim
            </h1>
            {!isLoading && enrollments?.length > 0 && (
              <p className="text-[var(--text-muted)] text-sm mt-1">
                Jami{' '}
                <span className="font-semibold text-[var(--text-primary)]">{enrollments.length}</span> ta kurs ·{' '}
                <span className="text-[#10B981] font-semibold">{completed.length}</span> ta yakunlangan
              </p>
            )}
          </div>
          <Link href="/courses">
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-white text-sm"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
            >
              <BookOpen className="w-4 h-4" />
              Yangi kurs qo'shish
            </motion.button>
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-8">
            <div className="flex gap-2">
              {[1,2,3].map(i => <Skeleton key={i} className="h-10 w-32 rounded-xl" />)}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-72 rounded-3xl" />)}
            </div>
          </div>
        ) : enrollments?.length === 0 ? (
          /* ── Bo'sh holat ── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <div className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6"
              style={{ background: 'linear-gradient(135deg, #6C2BD9/15, #2563EB/15)',
                       border: '1px dashed rgba(108,43,217,0.3)' }}>
              <BookOpen className="w-10 h-10 text-[#6C2BD9]" />
            </div>
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">
              Hali kurs yo'q
            </h2>
            <p className="text-sm text-[var(--text-muted)] mb-8 max-w-xs">
              Katalogdan kurs tanlang va AI yordamchisi bilan o'rganishni boshlang!
            </p>
            <Link href="/courses">
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                Kurslarni ko'rish <ArrowRight className="w-4 h-4" />
              </motion.button>
            </Link>
          </motion.div>
        ) : (
          <>
            {/* ── Filter bar ─────────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              {/* Tabs */}
              <div className="flex gap-1 p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                {tabs.map(({ key, label, count }) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={[
                      'relative flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200',
                      tab === key
                        ? 'text-white shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {tab === key && (
                      <motion.div
                        layoutId="tab-bg"
                        className="absolute inset-0 rounded-xl"
                        style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                    <span className={[
                      'relative z-10 text-xs px-1.5 py-0.5 rounded-md',
                      tab === key ? 'bg-white/20' : 'bg-[var(--bg)]',
                    ].join(' ')}>
                      {count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Kurs qidirish..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#6C2BD9] focus:ring-2 focus:ring-[#6C2BD9]/20 transition-all"
                />
              </div>
            </div>

            {/* ── Grid ───────────────────────────────────────────────────── */}
            <AnimatePresence mode="wait">
              {filtered.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-center py-16 text-[var(--text-muted)]"
                >
                  <Search className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="text-sm">Hech narsa topilmadi</p>
                </motion.div>
              ) : (
                <motion.div
                  key={tab + search}
                  variants={stagger} initial="hidden" animate="show"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
                >
                  {filtered.map((e: any) => (
                    <motion.div key={e.id} variants={fadeUp}>
                      <CourseCard enrollment={e} />
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </main>
    </div>
  );
}

function CourseCard({ enrollment }: { enrollment: any }) {
  const c         = enrollment.course;
  const isDone    = enrollment.progressPercent >= 100;
  const pct       = Math.round(enrollment.progressPercent);
  const lastLesson = c?.modules?.[0]?.lessons?.[0];

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden hover:border-[#6C2BD9]/40 hover:shadow-lg transition-all duration-300"
      style={{ '--tw-shadow-color': 'rgba(108,43,217,0.12)' } as any}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #1A1A2E, #16213E)' }}>
        {c.thumbnailUrl ? (
          <img
            src={c.thumbnailUrl}
            alt={c.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-white/20" />
          </div>
        )}

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {/* Status badge */}
        <div className="absolute top-3 right-3">
          {isDone ? (
            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
              style={{ background: 'rgba(16,185,129,0.9)', backdropFilter: 'blur(8px)' }}>
              <CheckCircle2 className="w-3 h-3" /> Yakunlandi
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold text-white"
              style={{ background: 'rgba(108,43,217,0.85)', backdropFilter: 'blur(8px)' }}>
              {pct}% ✓
            </span>
          )}
        </div>

        {/* Bottom progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
          <motion.div
            className="h-full"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.7, delay: 0.2 }}
            style={{ background: isDone ? '#10B981' : 'linear-gradient(90deg, #6C2BD9, #2563EB)' }}
          />
        </div>
      </div>

      {/* Body */}
      <div className="p-5">
        {/* Title */}
        <h3 className="font-bold text-[var(--text-primary)] mb-1.5 line-clamp-1 group-hover:text-[#6C2BD9] transition-colors">
          {c.title}
        </h3>

        {/* Meta */}
        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] mb-4">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDuration(c.durationMinutes)}
          </span>
          <span>·</span>
          <span>{c.lessonsCount} dars</span>
          {c.ratingAvg > 0 && (
            <>
              <span>·</span>
              <span className="flex items-center gap-0.5 text-yellow-400">
                <Star className="w-3 h-3 fill-current" />
                {Number(c.ratingAvg).toFixed(1)}
              </span>
            </>
          )}
        </div>

        {/* Progress detail */}
        <div className="mb-4">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-[var(--text-muted)]">Jarayon</span>
            <span className={`font-semibold ${isDone ? 'text-[#10B981]' : 'text-[#6C2BD9]'}`}>
              {pct}%
            </span>
          </div>
          <div className="h-2 bg-[var(--bg)] rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.7, delay: 0.25 }}
              style={{ background: isDone ? '#10B981' : 'linear-gradient(90deg, #6C2BD9, #2563EB)' }}
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {lastLesson ? (
            <Link href={`/learn/${c.id}/${lastLesson.id}`} className="flex-1">
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                className={[
                  'w-full flex items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold text-white transition-opacity',
                  isDone ? 'opacity-80 hover:opacity-100' : '',
                ].join(' ')}
                style={{
                  background: isDone
                    ? 'linear-gradient(135deg, #10B981, #059669)'
                    : 'linear-gradient(135deg, #6C2BD9, #2563EB)',
                }}
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                {isDone ? "Qayta ko'rish" : 'Davom etish'}
              </motion.button>
            </Link>
          ) : (
            <Link href={`/courses/${c.id}`} className="flex-1">
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                className="w-full flex items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold text-white"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                Kursni ochish <ChevronRight className="w-4 h-4" />
              </motion.button>
            </Link>
          )}

          {isDone && (
            <Link href="/certificates">
              <motion.button
                whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.95 }}
                className="w-10 h-10 rounded-2xl flex items-center justify-center border transition-colors"
                style={{
                  borderColor: 'rgba(16,185,129,0.4)',
                  color: '#10B981',
                  background: 'rgba(16,185,129,0.08)',
                }}
                title="Sertifikat"
              >
                <Trophy className="w-4 h-4" />
              </motion.button>
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}
