'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Shield, Bell, Palette, AlertTriangle,
  Eye, EyeOff, Lock, Check, ChevronRight,
  Sun, Moon, Mail, MessageCircle, Loader2,
  LogOut, Trash2, Key,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../../lib/store';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';

/* ── animation variants ──────────────────────────────────────────────────── */
const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp  = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

/* ── password strength ───────────────────────────────────────────────────── */
const STRENGTH_CHECKS = [
  { label: '8+ belgi',          test: (p: string) => p.length >= 8 },
  { label: 'Katta harf',        test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Raqam',             test: (p: string) => /\d/.test(p) },
  { label: "Maxsus belgi (!@#)", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];
const STRENGTH_COLORS = ['#EF4444', '#F59E0B', '#2563EB', '#10B981'];

function StrengthBar({ password }: { password: string }) {
  const score = STRENGTH_CHECKS.filter(c => c.test(password)).length;
  if (!password) return null;
  return (
    <div className="space-y-2 mt-2">
      <div className="flex gap-1">
        {[0,1,2,3].map(i => (
          <motion.div key={i} className="h-1 flex-1 rounded-full"
            animate={{ backgroundColor: i < score ? STRENGTH_COLORS[score - 1] : '#2D2D44' }}
            transition={{ duration: 0.3 }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {STRENGTH_CHECKS.map(({ label, test }) => {
          const ok = test(password);
          return (
            <span key={label} className="flex items-center gap-1 text-[10px]"
              style={{ color: ok ? '#10B981' : '#6B7280' }}>
              <Check className="w-2.5 h-2.5" style={{ opacity: ok ? 1 : 0.3 }} />
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* ── section card ────────────────────────────────────────────────────────── */
function SectionCard({
  icon, title, description, children, iconGradient,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
  iconGradient: string;
}) {
  return (
    <motion.div variants={fadeUp}
      className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="px-6 py-5 border-b border-[var(--border)] flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: iconGradient }}>
          {icon}
        </div>
        <div>
          <h2 className="font-bold text-[var(--text-primary)] text-sm">{title}</h2>
          <p className="text-xs text-[var(--text-muted)]">{description}</p>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </motion.div>
  );
}

/* ── toggle row ──────────────────────────────────────────────────────────── */
function ToggleRow({
  icon, label, description, checked, onChange,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-3 px-4 rounded-2xl transition-colors hover:bg-white/4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-muted)]"
          style={{ background: 'rgba(255,255,255,0.05)' }}>
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">{label}</p>
          <p className="text-xs text-[var(--text-muted)]">{description}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className="relative w-11 h-6 rounded-full transition-all duration-300 flex-shrink-0"
        style={{ background: checked ? '#6C2BD9' : 'rgba(255,255,255,0.1)' }}
      >
        <motion.div
          animate={{ x: checked ? 20 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow"
        />
      </button>
    </div>
  );
}

/* ── password field ──────────────────────────────────────────────────────── */
function PwField({
  label, value, onChange, show, onToggleShow, placeholder,
}: {
  label: string; value: string; onChange: (v: string) => void;
  show: boolean; onToggleShow: () => void; placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div>
      <label className="block text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <div className="relative">
        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors"
          style={{ color: focused ? '#6C2BD9' : 'var(--text-muted)' }} />
        <input
          type={show ? 'text' : 'password'}
          value={value}
          placeholder={placeholder ?? '••••••••'}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={[
            'w-full pl-10 pr-10 py-3 rounded-xl border text-sm transition-all outline-none',
            'bg-white/5 text-[var(--text-primary)] placeholder:text-gray-500',
            focused
              ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
              : 'border-[var(--border)] hover:border-white/20',
          ].join(' ')}
        />
        <button type="button" onClick={onToggleShow}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors">
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main page
═══════════════════════════════════════════════════════════════════════════ */
export default function SettingsPage() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  useEffect(() => { if (!user) router.push('/auth/login'); }, [user, router]);

  /* profile (for email / oauth info) */
  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get('/users/me').then(r => r.data),
    enabled: !!user,
  });

  /* ── theme ── */
  const [isDark, setIsDark] = useState(true);
  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);
  const toggleTheme = useCallback(() => {
    const html = document.documentElement;
    if (html.classList.contains('dark')) {
      html.classList.remove('dark');
      setIsDark(false);
      localStorage.setItem('theme', 'light');
    } else {
      html.classList.add('dark');
      setIsDark(true);
      localStorage.setItem('theme', 'dark');
    }
  }, []);

  /* ── notifications (localStorage) ── */
  const [notif, setNotif] = useState({
    emailStreak:   true,
    emailMarketing: false,
    telegramStreak: true,
    telegramNews:   false,
  });
  useEffect(() => {
    const saved = localStorage.getItem('notif_settings');
    if (saved) {
      try { setNotif(JSON.parse(saved)); } catch { /* ignore */ }
    }
  }, []);
  const updateNotif = (key: keyof typeof notif, value: boolean) => {
    const next = { ...notif, [key]: value };
    setNotif(next);
    localStorage.setItem('notif_settings', JSON.stringify(next));
    toast.success('Sozlama saqlandi');
  };

  /* ── password change ── */
  const [currentPw, setCurrentPw]     = useState('');
  const [newPw, setNewPw]             = useState('');
  const [confirmPw, setConfirmPw]     = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew]         = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwSuccess, setPwSuccess]     = useState(false);

  const passwordMutation = useMutation({
    mutationFn: () =>
      api.patch('/users/me/password', { currentPassword: currentPw, newPassword: newPw }),
    onSuccess: () => {
      setPwSuccess(true);
      setCurrentPw(''); setNewPw(''); setConfirmPw('');
      toast.success('Parol muvaffaqiyatli o\'zgartirildi');
      setTimeout(() => setPwSuccess(false), 3000);
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message ?? 'Parol o\'zgartirish muxaffaqiyatsiz'),
  });

  const score = STRENGTH_CHECKS.filter(c => c.test(newPw)).length;
  const canSubmit =
    currentPw.length >= 1 &&
    newPw.length >= 8 &&
    newPw === confirmPw &&
    score >= 2;

  /* ── logout ── */
  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <main className="mx-auto max-w-2xl px-4 sm:px-6 py-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-8"
        >
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
            <Key className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">Sozlamalar</h1>
            <p className="text-sm text-[var(--text-muted)]">Hisob va ko'rinish parametrlari</p>
          </div>
        </motion.div>

        <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">

          {/* ── Appearance ─────────────────────────────────────────────── */}
          <SectionCard
            icon={<Palette className="w-4 h-4 text-white" />}
            iconGradient="linear-gradient(135deg, #7C3AED, #2563EB)"
            title="Ko'rinish"
            description="Interfeys temasi"
          >
            <div className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ background: isDark ? 'rgba(108,43,217,0.2)' : 'rgba(245,158,11,0.2)' }}>
                  {isDark
                    ? <Moon className="w-4 h-4 text-[#a78bfa]" />
                    : <Sun className="w-4 h-4 text-[#F59E0B]" />
                  }
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {isDark ? 'Qorong\'i tema' : 'Yorug\' tema'}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {isDark ? 'Hozir dark mode yoqilgan' : 'Hozir light mode yoqilgan'}
                  </p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={toggleTheme}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all"
                style={
                  isDark
                    ? { background: 'rgba(245,158,11,0.1)', borderColor: 'rgba(245,158,11,0.3)', color: '#F59E0B' }
                    : { background: 'rgba(108,43,217,0.1)', borderColor: 'rgba(108,43,217,0.3)', color: '#6C2BD9' }
                }
              >
                {isDark ? <><Sun className="w-3.5 h-3.5" /> Yorug'</> : <><Moon className="w-3.5 h-3.5" /> Qorong'i</>}
              </motion.button>
            </div>
          </SectionCard>

          {/* ── Notifications ───────────────────────────────────────────── */}
          <SectionCard
            icon={<Bell className="w-4 h-4 text-white" />}
            iconGradient="linear-gradient(135deg, #F59E0B, #EF4444)"
            title="Bildirishnomalar"
            description="Email va Telegram xabarnomalar"
          >
            <div className="space-y-1">
              <ToggleRow
                icon={<Mail className="w-4 h-4" />}
                label="Streak eslatmasi (Email)"
                description="Har kuni o'qimagan bo'lsangiz eslatib turadi"
                checked={notif.emailStreak}
                onChange={v => updateNotif('emailStreak', v)}
              />
              <ToggleRow
                icon={<Mail className="w-4 h-4" />}
                label="Yangiliklar (Email)"
                description="Yangi kurslar va chegirmalar haqida"
                checked={notif.emailMarketing}
                onChange={v => updateNotif('emailMarketing', v)}
              />
              <div className="h-px bg-[var(--border)] my-2" />
              <ToggleRow
                icon={<MessageCircle className="w-4 h-4" />}
                label="Streak eslatmasi (Telegram)"
                description="Telegram botdan kunlik eslatma"
                checked={notif.telegramStreak}
                onChange={v => updateNotif('telegramStreak', v)}
              />
              <ToggleRow
                icon={<MessageCircle className="w-4 h-4" />}
                label="Yangiliklar (Telegram)"
                description="Yangi kurslar va maxsus takliflar"
                checked={notif.telegramNews}
                onChange={v => updateNotif('telegramNews', v)}
              />
            </div>
          </SectionCard>

          {/* ── Security / Password ─────────────────────────────────────── */}
          <SectionCard
            icon={<Shield className="w-4 h-4 text-white" />}
            iconGradient="linear-gradient(135deg, #10B981, #2563EB)"
            title="Xavfsizlik"
            description="Parol o'zgartirish"
          >
            {profile?.oauthProvider ? (
              <div className="flex items-center gap-3 py-3 px-4 rounded-2xl"
                style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                <AlertTriangle className="w-5 h-5 text-[#F59E0B] flex-shrink-0" />
                <p className="text-sm text-[var(--text-secondary)]">
                  Siz <span className="font-semibold capitalize text-[#F59E0B]">{profile.oauthProvider}</span> orqali kirdingiz. Parol o'zgartirish mavjud emas.
                </p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                {pwSuccess ? (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="flex flex-col items-center justify-center py-8 text-center"
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 14 }}
                      className="w-14 h-14 rounded-full flex items-center justify-center mb-4"
                      style={{ background: 'rgba(16,185,129,0.15)' }}
                    >
                      <Check className="w-7 h-7 text-[#10B981]" />
                    </motion.div>
                    <p className="font-bold text-[var(--text-primary)]">Parol o'zgartirildi!</p>
                    <p className="text-sm text-[var(--text-muted)] mt-1">Keyingi kirishda yangi paroldan foydalaning</p>
                  </motion.div>
                ) : (
                  <motion.div key="form" className="space-y-4">
                    <PwField
                      label="Joriy parol"
                      value={currentPw}
                      onChange={setCurrentPw}
                      show={showCurrent}
                      onToggleShow={() => setShowCurrent(v => !v)}
                    />
                    <PwField
                      label="Yangi parol"
                      value={newPw}
                      onChange={setNewPw}
                      show={showNew}
                      onToggleShow={() => setShowNew(v => !v)}
                      placeholder="Kamida 8 belgi"
                    />
                    {newPw && <StrengthBar password={newPw} />}

                    <PwField
                      label="Yangi parolni tasdiqlang"
                      value={confirmPw}
                      onChange={setConfirmPw}
                      show={showConfirm}
                      onToggleShow={() => setShowConfirm(v => !v)}
                    />
                    {confirmPw && newPw !== confirmPw && (
                      <p className="text-xs text-[#EF4444] -mt-2">Parollar mos kelmadi</p>
                    )}
                    {confirmPw && newPw === confirmPw && (
                      <p className="text-xs text-[#10B981] -mt-2 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Parollar mos
                      </p>
                    )}

                    <motion.button
                      whileHover={{ scale: canSubmit ? 1.02 : 1 }}
                      whileTap={{ scale: canSubmit ? 0.97 : 1 }}
                      onClick={() => canSubmit && passwordMutation.mutate()}
                      disabled={!canSubmit || passwordMutation.isPending}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                    >
                      {passwordMutation.isPending
                        ? <><Loader2 className="w-4 h-4 animate-spin" /> O'zgartirilmoqda...</>
                        : <><Shield className="w-4 h-4" /> Parolni o'zgartirish</>
                      }
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </SectionCard>

          {/* ── Account / Danger zone ───────────────────────────────────── */}
          <SectionCard
            icon={<AlertTriangle className="w-4 h-4 text-white" />}
            iconGradient="linear-gradient(135deg, #EF4444, #F59E0B)"
            title="Hisob"
            description="Xavfli amallar"
          >
            <div className="space-y-3">
              {/* Account info */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  { label: 'Email', value: profile?.email ?? '—' },
                  { label: 'Rol', value: profile?.role === 'STUDENT' ? 'Talaba' : profile?.role === 'INSTRUCTOR' ? 'Ustoz' : 'Admin' },
                ].map(({ label, value }) => (
                  <div key={label} className="px-4 py-3 rounded-2xl"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                    <p className="text-xs text-[var(--text-muted)] mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{value}</p>
                  </div>
                ))}
              </div>

              {/* Logout */}
              <motion.button
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={handleLogout}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-semibold transition-all group"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                <span className="flex items-center gap-2 group-hover:text-[var(--text-primary)] transition-colors">
                  <LogOut className="w-4 h-4" />
                  Hisobdan chiqish
                </span>
                <ChevronRight className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-opacity" />
              </motion.button>

              {/* Delete account */}
              <motion.button
                whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}
                onClick={() => toast.error('Hisob o\'chirish uchun qo\'llab-quvvatlash bilan bog\'laning', { description: 'support@careermind.uz' })}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-semibold transition-all group"
                style={{ borderColor: 'rgba(239,68,68,0.2)', color: '#EF4444', background: 'rgba(239,68,68,0.04)' }}
              >
                <span className="flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  Hisobni o'chirish
                </span>
                <ChevronRight className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-opacity" />
              </motion.button>
            </div>
          </SectionCard>

        </motion.div>
      </main>
    </div>
  );
}
