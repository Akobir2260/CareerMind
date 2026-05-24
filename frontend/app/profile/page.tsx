'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User, Camera, Save, Loader2, Flame, Star, Zap,
  BookOpen, Trophy, Target, CheckCircle2, Shield,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../lib/store';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';
import { Skeleton } from '../../components/ui/skeleton';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.32 } },
};

const ROLE_LABEL: Record<string, string> = {
  STUDENT:    'Talaba',
  INSTRUCTOR: 'Ustoz',
  ADMIN:      'Admin',
};
const ROLE_COLOR: Record<string, string> = {
  STUDENT:    'rgba(108,43,217,0.25)',
  INSTRUCTOR: 'rgba(16,185,129,0.2)',
  ADMIN:      'rgba(245,158,11,0.2)',
};
const ROLE_TEXT: Record<string, string> = {
  STUDENT:    '#a78bfa',
  INSTRUCTOR: '#34d399',
  ADMIN:      '#fbbf24',
};

const BADGE_META: Record<string, { emoji: string; label: string; color: string }> = {
  FIRST_LESSON:    { emoji: '🎯', label: 'Birinchi dars',    color: '#6C2BD9' },
  STREAK_7:        { emoji: '🔥', label: '7 kun streak',     color: '#F59E0B' },
  STREAK_30:       { emoji: '⚡', label: '30 kun streak',    color: '#F59E0B' },
  COURSE_COMPLETE: { emoji: '🏆', label: 'Kurs yakunlandi',  color: '#10B981' },
  FAST_LEARNER:    { emoji: '🚀', label: 'Tez o\'rganuvchi', color: '#2563EB' },
  NIGHT_OWL:       { emoji: '🦉', label: 'Tungi o\'quvchi',  color: '#7C3AED' },
};

const GOAL_OPTIONS = [
  { value: 15,  label: '15 min' },
  { value: 30,  label: '30 min' },
  { value: 60,  label: '1 soat' },
  { value: 120, label: '2 soat' },
];

function inputCls(focused: boolean) {
  return [
    'w-full px-4 py-3 rounded-xl border text-sm transition-all outline-none',
    'bg-white/5 text-white placeholder:text-gray-500',
    focused
      ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
      : 'border-white/10 hover:border-white/20',
  ].join(' ');
}

export default function ProfilePage() {
  const { user, setAuth } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();

  const [fullName, setFullName]       = useState('');
  const [dailyGoalMin, setDailyGoal]  = useState(15);
  const [nameFocused, setNameFocused] = useState(false);

  useEffect(() => { if (!user) router.push('/auth/login'); }, [user, router]);

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile'],
    queryFn:  () => api.get('/users/me').then((r) => r.data),
    enabled:  !!user,
  });

  useEffect(() => {
    if (profile) {
      setFullName(profile.fullName ?? '');
      setDailyGoal(profile.dailyGoalMin ?? 15);
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: (data: { fullName: string; dailyGoalMin: number }) =>
      api.put('/users/me', data).then((r) => r.data),
    onSuccess: (updated) => {
      toast.success('Profil yangilandi');
      qc.invalidateQueries({ queryKey: ['profile'] });
      if (user) setAuth({ ...user, fullName: updated.fullName }, useAuthStore.getState().token ?? '');
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Xato yuz berdi'),
  });

  const avatarMutation = useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return api.post('/users/me/avatar', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then((r) => r.data);
    },
    onSuccess: () => {
      toast.success('Rasm yangilandi');
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Rasm yuklanmadi'),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg)]">
        <Navbar />
        <div className="mx-auto max-w-4xl px-4 py-10 space-y-5">
          <Skeleton className="h-56 rounded-3xl" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      </div>
    );
  }

  const initials = profile?.fullName
    ?.split(' ')
    .map((w: string) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() ?? '?';

  const xp    = profile?.totalXp   ?? 0;
  const streak = profile?.streakDays ?? 0;
  const badges = profile?.badges    ?? [];
  const role   = profile?.role      ?? 'STUDENT';

  const levelThresholds = [0, 500, 1500, 3000, 6000, 10000];
  const levelIdx = levelThresholds.findLastIndex((t: number) => xp >= t);
  const levelNames = ['Yangi boshlovchi', 'O\'rganuvchi', 'O\'rta', 'Ilg\'or', 'Mutaxassis', 'Ustod'];
  const levelName  = levelNames[levelIdx] ?? 'Yangi boshlovchi';
  const nextXp     = levelThresholds[levelIdx + 1] ?? levelThresholds[levelThresholds.length - 1];
  const prevXp     = levelThresholds[levelIdx] ?? 0;
  const levelPct   = Math.min(100, Math.round(((xp - prevXp) / (nextXp - prevXp)) * 100));

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">

          {/* ── Hero card ───────────────────────────────────────────────── */}
          <motion.div variants={fadeUp}
            className="relative rounded-3xl overflow-hidden border border-white/10"
            style={{ boxShadow: '0 16px 60px rgba(108,43,217,0.15)' }}
          >
            {/* Cover gradient */}
            <div className="h-36 relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1a0a2e 50%, #0a1535 100%)' }}>
              <div className="absolute -top-10 -left-10 w-60 h-60 rounded-full opacity-20 blur-3xl"
                style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
              <div className="absolute -bottom-10 right-0 w-48 h-48 rounded-full opacity-15 blur-3xl"
                style={{ background: 'radial-gradient(circle, #F59E0B, transparent)' }} />
              {[...Array(3)].map((_, i) => (
                <Star key={i} className="absolute text-yellow-400/20 fill-yellow-400/10"
                  style={{ width: 10 + i*5, height: 10 + i*5, top: `${20+i*20}%`, right: `${8+i*10}%` }} />
              ))}
            </div>

            {/* Avatar + info */}
            <div className="bg-[var(--surface)] px-6 pb-6">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 sm:-mt-14">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.1 }}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-4 border-[var(--surface)] shadow-xl"
                    style={{ boxShadow: '0 8px 32px rgba(108,43,217,0.3)' }}
                  >
                    {profile?.avatarUrl ? (
                      <img src={profile.avatarUrl} alt="avatar"
                        className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-white"
                        style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                        {initials}
                      </div>
                    )}
                  </motion.div>

                  <label
                    className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer border border-[var(--border)] transition-all hover:scale-110"
                    style={{ background: 'var(--surface)', boxShadow: '0 2px 8px rgba(0,0,0,0.3)' }}
                  >
                    {avatarMutation.isPending
                      ? <Loader2 className="w-4 h-4 animate-spin text-[#6C2BD9]" />
                      : <Camera className="w-4 h-4 text-[var(--text-muted)]" />
                    }
                    <input type="file" accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) avatarMutation.mutate(f); }} />
                  </label>
                </div>

                {/* Name + meta */}
                <div className="flex-1 min-w-0 pb-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h1 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] truncate">
                      {profile?.fullName}
                    </h1>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                      style={{ background: ROLE_COLOR[role], color: ROLE_TEXT[role] }}>
                      {ROLE_LABEL[role] ?? role}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-muted)]">{profile?.email}</p>

                  {/* XP level bar */}
                  <div className="mt-3 max-w-xs">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[var(--text-muted)]">{levelName}</span>
                      <span className="font-semibold text-[#6C2BD9]">{xp} XP</span>
                    </div>
                    <div className="h-1.5 bg-[var(--bg)] rounded-full overflow-hidden">
                      <motion.div
                        className="h-full rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${levelPct}%` }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        style={{ background: 'linear-gradient(90deg, #6C2BD9, #F59E0B)' }}
                      />
                    </div>
                    <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                      {levelIdx < levelNames.length - 1
                        ? `Keyingi daraja: ${nextXp - xp} XP kerak`
                        : 'Maksimal daraja!'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── Stats row ───────────────────────────────────────────────── */}
          <motion.div variants={fadeUp}
            className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: <Zap className="w-5 h-5" />,    value: xp,     label: 'Umumiy XP',   color: '#6C2BD9', bg: 'rgba(108,43,217,0.15)' },
              { icon: <Flame className="w-5 h-5" />,   value: `🔥 ${streak}`, label: 'Streak kun', color: '#F59E0B', bg: 'rgba(245,158,11,0.15)' },
              { icon: <Trophy className="w-5 h-5" />,  value: badges.length, label: 'Badge',    color: '#10B981', bg: 'rgba(16,185,129,0.15)' },
              { icon: <Target className="w-5 h-5" />,  value: `${dailyGoalMin} min`, label: 'Kunlik maqsad', color: '#2563EB', bg: 'rgba(37,99,235,0.15)' },
            ].map((s, i) => (
              <motion.div key={i}
                whileHover={{ y: -3 }}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col gap-3 transition-all hover:border-[#6C2BD9]/30"
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: s.bg, color: s.color }}>
                  {s.icon}
                </div>
                <div>
                  <p className="text-xl font-bold text-[var(--text-primary)]">{s.value}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{s.label}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

            {/* ── Edit form ─────────────────────────────────────────────── */}
            <motion.div variants={fadeUp}
              className="md:col-span-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                  <User className="w-4 h-4 text-white" />
                </div>
                <h2 className="font-bold text-[var(--text-primary)]">Profil ma'lumotlari</h2>
              </div>

              {/* Full name */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                  To'liq ism
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4"
                    style={{ color: nameFocused ? '#6C2BD9' : 'var(--text-muted)' }} />
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onFocus={() => setNameFocused(true)}
                    onBlur={() => setNameFocused(false)}
                    placeholder="Ismingiz"
                    className={inputCls(nameFocused) + ' pl-10'}
                  />
                </div>
              </div>

              {/* Email (read-only) */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                  Email
                </label>
                <div className="relative">
                  <Shield className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    value={profile?.email ?? ''}
                    readOnly
                    className="w-full pl-10 px-4 py-3 rounded-xl border border-white/5 bg-white/3 text-sm text-[var(--text-muted)] cursor-not-allowed select-none"
                  />
                  {profile?.isEmailVerified && (
                    <CheckCircle2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#10B981]" />
                  )}
                </div>
              </div>

              {/* Daily goal */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Kunlik o'qish maqsadi
                  </span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {GOAL_OPTIONS.map(({ value, label }) => (
                    <motion.button
                      key={value}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setDailyGoal(value)}
                      className="py-2.5 rounded-xl text-sm font-semibold border transition-all"
                      style={
                        dailyGoalMin === value
                          ? { background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', color: '#fff', border: 'none' }
                          : { borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'transparent' }
                      }
                    >
                      {label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Save */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => updateMutation.mutate({ fullName, dailyGoalMin })}
                disabled={updateMutation.isPending}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-white transition-opacity disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                {updateMutation.isPending
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Saqlanmoqda...</>
                  : <><Save className="w-4 h-4" /> Saqlash</>
                }
              </motion.button>
            </motion.div>

            {/* ── Badges ────────────────────────────────────────────────── */}
            <motion.div variants={fadeUp}
              className="md:col-span-2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #F59E0B, #EF4444)' }}>
                  <Star className="w-4 h-4 text-white fill-white" />
                </div>
                <h2 className="font-bold text-[var(--text-primary)]">Badgelar</h2>
                {badges.length > 0 && (
                  <span className="ml-auto text-xs px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: 'rgba(245,158,11,0.15)', color: '#F59E0B' }}>
                    {badges.length}
                  </span>
                )}
              </div>

              {badges.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <motion.div
                    animate={{ rotate: [-8, 8, -4, 4, 0] }}
                    transition={{ duration: 1.4, delay: 0.5 }}
                    className="text-4xl mb-3"
                  >
                    🏅
                  </motion.div>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    Hali badge yo'q.<br />Darslarni o'rganib badge oling!
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {badges.map((b: any, i: number) => {
                    const meta = BADGE_META[b.badge] ?? { emoji: '⭐', label: b.badge, color: '#6C2BD9' };
                    return (
                      <motion.div
                        key={b.id ?? i}
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="flex items-center gap-3 p-3 rounded-2xl border border-[var(--border)] transition-all hover:border-[#6C2BD9]/30"
                        style={{ background: 'rgba(255,255,255,0.02)' }}
                      >
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                          style={{ background: `${meta.color}22`, border: `1px solid ${meta.color}33` }}>
                          {meta.emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {meta.label}
                          </p>
                          {b.earnedAt && (
                            <p className="text-xs text-[var(--text-muted)]">
                              {new Date(b.earnedAt).toLocaleDateString('uz-UZ')}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Account info */}
              <div className="mt-5 pt-5 border-t border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)] mb-3 uppercase tracking-wider font-semibold">
                  Hisob
                </p>
                <div className="space-y-2 text-xs text-[var(--text-muted)]">
                  <div className="flex justify-between">
                    <span>Ro'yxatdan o'tish</span>
                    <span className="font-medium text-[var(--text-secondary)]">
                      {profile?.createdAt
                        ? new Date(profile.createdAt).toLocaleDateString('uz-UZ')
                        : '—'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Email holati</span>
                    <span className={`font-semibold flex items-center gap-1 ${profile?.isEmailVerified ? 'text-[#10B981]' : 'text-[#EF4444]'}`}>
                      {profile?.isEmailVerified ? <><CheckCircle2 className="w-3 h-3" /> Tasdiqlangan</> : 'Tasdiqlanmagan'}
                    </span>
                  </div>
                  {profile?.oauthProvider && (
                    <div className="flex justify-between">
                      <span>Kirish usuli</span>
                      <span className="font-medium text-[var(--text-secondary)] capitalize">
                        {profile.oauthProvider}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

        </motion.div>
      </main>
    </div>
  );
}
