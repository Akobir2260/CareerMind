'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Flame, Zap, BookOpen, Trophy, ArrowRight, Play,
  Target, TrendingUp, ChevronRight, Star, Clock,
} from 'lucide-react';
import { motion, useInView } from 'framer-motion';
import { useAuthStore } from '../../lib/store';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';
import { Skeleton } from '../../components/ui/skeleton';

const BADGE_META: Record<string, { icon: string; label: string; color: string }> = {
  FIRST_LESSON:    { icon: '🎯', label: 'Birinchi dars',   color: '#6C2BD9' },
  STREAK_7:        { icon: '🔥', label: '7 kun streak',    color: '#F59E0B' },
  STREAK_30:       { icon: '🏆', label: '30 kun streak',   color: '#F59E0B' },
  COURSE_COMPLETE: { icon: '🎓', label: 'Kurs yakunlandi', color: '#10B981' },
  FAST_LEARNER:    { icon: '⚡', label: "Tez o'quvchi",    color: '#2563EB' },
  NIGHT_OWL:       { icon: '🦉', label: 'Tungi boyqush',   color: '#8B5CF6' },
};

function greeting(name: string) {
  const h = new Date().getHours();
  if (h < 6)  return  `Yaxshi tun, ${name}! 🌙`;
  if (h < 12) return  `Xayrli tong, ${name}! ☀️`;
  if (h < 17) return  `Xayrli kun, ${name}! 👋`;
  if (h < 21) return  `Yaxshi kechki payt, ${name}! 🌆`;
  return               `Yaxshi kechqurun, ${name}! 🌙`;
}

// Animatsiyali raqam counter
function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  useEffect(() => {
    if (!inView || !ref.current) return;
    let start = 0;
    const step = Math.ceil(to / 40);
    const t = setInterval(() => {
      start = Math.min(start + step, to);
      if (ref.current) ref.current.textContent = start + suffix;
      if (start >= to) clearInterval(t);
    }, 30);
    return () => clearInterval(t);
  }, [inView, to, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const router   = useRouter();

  useEffect(() => { if (!user) router.push('/auth/login'); }, [user, router]);

  const { data: streak, isLoading: streakLoading } = useQuery({
    queryKey: ['streak'],
    queryFn: () => api.get('/users/me/streak').then((r) => r.data),
    enabled: !!user,
  });

  const { data: enrollments, isLoading: enLoading } = useQuery({
    queryKey: ['enrollments'],
    queryFn: () => api.get('/enrollments/my').then((r) => r.data),
    enabled: !!user,
  });

  if (!user) return null;

  const inProgress  = enrollments?.filter((e: any) => e.progressPercent < 100)  ?? [];
  const completed   = enrollments?.filter((e: any) => e.progressPercent >= 100) ?? [];
  const lastCourse  = inProgress[0];
  const xpPct       = streak ? Math.round(((500 - streak.xpToNextLevel) / 500) * 100) : 0;
  const weekDays    = streak?.weeklyActivity ?? [];
  const maxLessons  = Math.max(...weekDays.map((d: any) => d.lessonsCompleted), 1);

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Greeting ──────────────────────────────────────────────────────── */}
        <motion.div
          variants={stagger} initial="hidden" animate="show"
          className="mb-8"
        >
          <motion.h1 variants={fadeUp} className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            {greeting(user.fullName.split(' ')[0])}
          </motion.h1>
          <motion.p variants={fadeUp} className="text-[var(--text-muted)] mt-1 text-sm">
            {inProgress.length > 0
              ? `${inProgress.length} ta kurs davom etmoqda · bugun ham o'qing!`
              : "Yangi kurs tanlang va o'qishni boshlang!"}
          </motion.p>
        </motion.div>

        {/* ── Top stats ─────────────────────────────────────────────────────── */}
        <motion.div
          variants={stagger} initial="hidden" animate="show"
          className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6"
        >
          {[
            {
              icon: <Flame className="w-5 h-5" />,
              color: '#F59E0B', bg: 'rgba(245,158,11,0.12)',
              value: streak?.streakDays ?? 0, suffix: '',
              label: 'kun streak', loading: streakLoading,
            },
            {
              icon: <Zap className="w-5 h-5" />,
              color: '#6C2BD9', bg: 'rgba(108,43,217,0.12)',
              value: streak?.totalXp ?? 0, suffix: '',
              label: 'umumiy XP', loading: streakLoading,
            },
            {
              icon: <BookOpen className="w-5 h-5" />,
              color: '#2563EB', bg: 'rgba(37,99,235,0.12)',
              value: enrollments?.length ?? 0, suffix: '',
              label: 'kurs', loading: enLoading,
            },
            {
              icon: <Trophy className="w-5 h-5" />,
              color: '#10B981', bg: 'rgba(16,185,129,0.12)',
              value: completed.length, suffix: '',
              label: 'yakunlangan', loading: enLoading,
            },
          ].map(({ icon, color, bg, value, suffix, label, loading }) => (
            <motion.div key={label} variants={fadeUp}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex items-center gap-3"
            >
              {loading ? <Skeleton className="h-12 w-full rounded-xl" /> : (
                <>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: bg, color }}>
                    {icon}
                  </div>
                  <div>
                    <div className="text-xl font-bold text-[var(--text-primary)] leading-none">
                      <Counter to={value} suffix={suffix} />
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">{label}</div>
                  </div>
                </>
              )}
            </motion.div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* ── Chap ustun ──────────────────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-5">

            {/* Davom ettirish kartasi */}
            {enLoading ? (
              <Skeleton className="h-44 rounded-3xl" />
            ) : lastCourse ? (
              <motion.div
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                className="relative rounded-3xl overflow-hidden p-6 text-white"
                style={{ background: 'linear-gradient(135deg, #6C2BD9 0%, #2563EB 100%)' }}
              >
                {/* Orb */}
                <div className="absolute -top-8 -right-8 w-40 h-40 rounded-full opacity-20 blur-2xl"
                  style={{ background: 'radial-gradient(circle, #fff, transparent)' }} />

                <p className="text-purple-200 text-xs font-medium uppercase tracking-wider mb-2">
                  ▶ Davom ettiring
                </p>
                <h2 className="text-xl font-bold mb-4 leading-tight">{lastCourse.course.title}</h2>

                {/* Progress */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="flex-1 h-2.5 bg-white/20 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-white rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${lastCourse.progressPercent}%` }}
                      transition={{ duration: 0.8, delay: 0.3 }}
                    />
                  </div>
                  <span className="text-sm text-purple-200 font-semibold tabular-nums whitespace-nowrap">
                    {Math.round(lastCourse.progressPercent)}%
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <Link href="/my-courses">
                    <motion.button
                      whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                      className="flex items-center gap-2 bg-white text-[#6C2BD9] rounded-xl px-5 py-2.5 text-sm font-bold"
                    >
                      <Play className="w-3.5 h-3.5 fill-[#6C2BD9]" />
                      Davom etish
                    </motion.button>
                  </Link>
                  {inProgress.length > 1 && (
                    <span className="text-xs text-purple-200">
                      +{inProgress.length - 1} ta kurs
                    </span>
                  )}
                </div>
              </motion.div>
            ) : !enLoading && (
              <motion.div
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-dashed border-[var(--border)] p-8 text-center"
              >
                <BookOpen className="w-12 h-12 mx-auto mb-3 text-[var(--text-muted)]" />
                <h3 className="font-semibold text-[var(--text-primary)] mb-1">Hali kurs yo'q</h3>
                <p className="text-sm text-[var(--text-muted)] mb-4">Birinchi kursni tanlang va o'qishni boshlang</p>
                <Link href="/courses">
                  <motion.button
                    whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-white text-sm"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                  >
                    Kurslarni ko'rish <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </Link>
              </motion.div>
            )}

            {/* Haftalik faollik */}
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#6C2BD9]" />
                  Haftalik faollik
                </h3>
                {streak && (
                  <span className="text-xs text-[var(--text-muted)] bg-[var(--bg)] px-2.5 py-1 rounded-full">
                    Jami: {weekDays.reduce((s: number, d: any) => s + d.lessonsCompleted, 0)} dars
                  </span>
                )}
              </div>

              {streakLoading ? (
                <div className="flex gap-2">
                  {Array(7).fill(0).map((_, i) => <Skeleton key={i} className="h-20 flex-1 rounded-xl" />)}
                </div>
              ) : weekDays.length > 0 ? (
                <div className="flex gap-2 items-end h-24">
                  {weekDays.map((day: any, idx: number) => {
                    const pct  = day.lessonsCompleted ? (day.lessonsCompleted / maxLessons) * 100 : 0;
                    const name = new Date(day.date).toLocaleDateString('uz-UZ', { weekday: 'short' });
                    const isToday = new Date(day.date).toDateString() === new Date().toDateString();
                    return (
                      <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5">
                        <div className="w-full flex flex-col justify-end rounded-xl overflow-hidden"
                          style={{ height: 72, background: 'var(--bg)' }}>
                          <motion.div
                            className="w-full rounded-xl"
                            initial={{ height: 0 }}
                            animate={{ height: `${Math.max(pct, day.lessonsCompleted ? 6 : 0)}%` }}
                            transition={{ duration: 0.5, delay: idx * 0.05 }}
                            style={{
                              background: isToday
                                ? 'linear-gradient(180deg, #6C2BD9, #2563EB)'
                                : day.lessonsCompleted ? '#6C2BD9' : 'transparent',
                              opacity: day.lessonsCompleted ? 1 : 0,
                            }}
                          />
                        </div>
                        <span className={`text-[10px] ${isToday ? 'text-[#6C2BD9] font-bold' : 'text-[var(--text-muted)]'}`}>
                          {name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-muted)] text-center py-8">
                  Faollik ma'lumotlari yuklanmoqda...
                </p>
              )}
            </motion.div>

            {/* Kurslarim */}
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#2563EB]" />
                  Kurslarim
                </h3>
                <Link href="/my-courses"
                  className="text-xs text-[#6C2BD9] hover:underline flex items-center gap-1 font-medium">
                  Barchasi <ChevronRight className="w-3 h-3" />
                </Link>
              </div>

              {enLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
                </div>
              ) : enrollments?.length === 0 ? (
                <div className="text-center py-8">
                  <BookOpen className="w-10 h-10 text-[var(--text-muted)] mx-auto mb-3 opacity-40" />
                  <p className="text-sm text-[var(--text-muted)]">Hali kursga yozilmagansiz</p>
                  <Link href="/courses" className="text-sm text-[#6C2BD9] hover:underline mt-2 inline-block font-medium">
                    Kurslarni ko'rish →
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {enrollments?.slice(0, 4).map((e: any, idx: number) => (
                    <motion.div
                      key={e.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.06 }}
                    >
                      <Link href="/my-courses"
                        className="flex items-center gap-3.5 p-3 rounded-2xl hover:bg-[var(--bg)] transition-colors group">
                        {/* Thumbnail */}
                        <div className="w-12 h-12 rounded-xl flex-shrink-0 overflow-hidden"
                          style={{ background: 'linear-gradient(135deg, #1A1A2E, #16213E)' }}>
                          {e.course.thumbnailUrl
                            ? <img src={e.course.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                            : <div className="w-full h-full flex items-center justify-center">
                                <BookOpen className="w-5 h-5 text-white/30" />
                              </div>
                          }
                        </div>
                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[#6C2BD9] transition-colors">
                            {e.course.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <div className="flex-1 h-1.5 bg-[var(--bg)] rounded-full overflow-hidden">
                              <motion.div
                                className="h-full rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${e.progressPercent}%` }}
                                transition={{ duration: 0.6, delay: idx * 0.06 + 0.2 }}
                                style={{
                                  background: e.progressPercent >= 100
                                    ? '#10B981'
                                    : e.progressPercent > 0
                                      ? 'linear-gradient(90deg, #6C2BD9, #2563EB)'
                                      : '#6C2BD9',
                                }}
                              />
                            </div>
                            <span className="text-xs text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                              {Math.round(e.progressPercent)}%
                            </span>
                            {e.progressPercent >= 100 && (
                              <span className="text-[10px] text-[#10B981] font-bold">✓</span>
                            )}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* ── O'ng sidebar ────────────────────────────────────────────────── */}
          <div className="space-y-5">

            {/* Streak + XP + Level */}
            {streakLoading ? (
              <Skeleton className="h-52 rounded-3xl" />
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                {/* Streak */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
                      style={{ background: 'rgba(245,158,11,0.12)' }}>
                      🔥
                    </div>
                    <div>
                      <div className="text-xl font-bold text-[var(--text-primary)] leading-none">
                        <Counter to={streak?.streakDays ?? 0} /> kun
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">ketma-ket streak</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-bold text-[var(--text-primary)] leading-none">
                      <Counter to={streak?.totalXp ?? 0} />
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">XP</div>
                  </div>
                </div>

                {/* Level bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#6C2BD9] font-semibold">Level {streak?.level ?? 1}</span>
                    <span className="text-[var(--text-muted)]">{streak?.xpToNextLevel ?? 500} XP qoldi</span>
                  </div>
                  <div className="h-2.5 bg-[var(--bg)] rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: 'linear-gradient(90deg, #6C2BD9, #2563EB)' }}
                      initial={{ width: 0 }}
                      animate={{ width: `${xpPct}%` }}
                      transition={{ duration: 0.8, delay: 0.2 }}
                    />
                  </div>
                </div>

                {/* Bugungi maqsad */}
                <div className="mt-4 p-3 rounded-2xl bg-[var(--bg)] flex items-center gap-3">
                  <Target className="w-4 h-4 text-[#10B981] flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs text-[var(--text-muted)]">Bugungi maqsad</p>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {user.dailyGoalMin ?? 15} daqiqa
                    </p>
                  </div>
                  {streak?.studiedTodayMinutes > 0 && (
                    <span className="text-xs text-[#10B981] font-bold">✓</span>
                  )}
                </div>
              </motion.div>
            )}

            {/* Badgelar */}
            {!streakLoading && streak?.badges?.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
                className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <h3 className="font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-yellow-400" />
                  Badgelar
                  <span className="ml-auto text-xs text-[var(--text-muted)] bg-[var(--bg)] px-2 py-0.5 rounded-full">
                    {streak.badges.length}
                  </span>
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {streak.badges.slice(0, 6).map((b: any, i: number) => {
                    const meta = BADGE_META[b.badge] ?? { icon: '🏅', label: b.badge, color: '#6C2BD9' };
                    return (
                      <motion.div
                        key={b.id}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: i * 0.06 + 0.2, type: 'spring', stiffness: 200 }}
                        className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl bg-[var(--bg)] cursor-default"
                        title={meta.label}
                        style={{ border: `1px solid ${meta.color}20` }}
                      >
                        <span className="text-2xl">{meta.icon}</span>
                        <span className="text-[9px] text-[var(--text-muted)] text-center leading-tight font-medium">
                          {meta.label}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Tezkor havolalar */}
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <h3 className="font-semibold text-[var(--text-primary)] mb-3 text-sm">Tezkor havolalar</h3>
              <div className="space-y-2">
                {[
                  { href: '/courses',      icon: <Star className="w-4 h-4" />,     label: 'Yangi kurs topish',    color: '#F59E0B' },
                  { href: '/my-courses',   icon: <BookOpen className="w-4 h-4" />, label: 'Barcha kurslarim',     color: '#2563EB' },
                  { href: '/certificates', icon: <Trophy className="w-4 h-4" />,   label: 'Sertifikatlarim',      color: '#10B981' },
                ].map(({ href, icon, label, color }) => (
                  <Link key={href} href={href}
                    className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg)] transition-colors group">
                    <span className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: `${color}18`, color }}>
                      {icon}
                    </span>
                    <span className="text-sm text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                      {label}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                  </Link>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
