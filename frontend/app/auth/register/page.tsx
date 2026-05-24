'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, User, BookOpen, Phone, Send, Eye, EyeOff, ArrowRight, CheckCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../lib/api';

// Parol kuchi ko'rsatkichi
function StrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ['', '#EF4444', '#F59E0B', '#3B82F6', '#10B981'];
  const labels = ['', 'Juda zaif', 'Zaif', "O'rtacha", 'Kuchli'];
  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex-1 h-1 rounded-full overflow-hidden bg-[var(--border)]">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: score >= i ? '100%' : '0%' }}
              transition={{ duration: 0.3 }}
              style={{ background: colors[score] }}
            />
          </div>
        ))}
      </div>
      <p className="text-xs" style={{ color: colors[score] }}>{labels[score]}</p>
    </motion.div>
  );
}

const formatPhone = (digits: string) => {
  if (!digits) return '';
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  if (digits.length <= 7) return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
};

const phoneToE164 = (formatted: string) => {
  const digits = formatted.replace(/\D/g, '');
  const local = digits.startsWith('998') ? digits.slice(3) : digits;
  return local ? `+998${local}` : '';
};

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phoneNumber: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [focused, setFocused] = useState<string | null>(null);
  const [telegramBotUrl, setTelegramBotUrl] = useState<string | null>(null);
  const [useTelegram, setUseTelegram] = useState(false);

  const set = (field: string, val: string) => {
    setForm((f) => ({ ...f, [field]: val }));
    setErrors((e) => ({ ...e, [field]: '' }));
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 9);
    set('phoneNumber', formatPhone(digits));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Ism kiritilmadi';
    if (!form.email) e.email = 'Email kiritilmadi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email noto'g'ri formatda";
    if (form.password.length < 8) e.password = "Kamida 8 ta belgidan iborat bo'lishi kerak";
    if (useTelegram) {
      const d = form.phoneNumber.replace(/\D/g, '');
      if (!d) e.phoneNumber = "Telefon raqam kiritilmadi";
      else if (d.length !== 9) e.phoneNumber = "9 ta raqam kiriting";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const payload: Record<string, string> = {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };
      if (useTelegram && form.phoneNumber) payload.phoneNumber = phoneToE164(form.phoneNumber);

      const res = await api.post<{ message: string; telegramBotUrl?: string }>('/auth/register', payload);
      if (res.data.telegramBotUrl) {
        setTelegramBotUrl(res.data.telegramBotUrl);
      } else {
        toast.success('Emailingizga tasdiqlash kodi yuborildi!');
        router.push(`/auth/verify?email=${encodeURIComponent(form.email)}`);
      }
    } catch (err: any) {
      const msg = err.response?.data?.message;
      toast.error(typeof msg === 'string' ? msg : "Xato yuz berdi. Qayta urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  };

  const inputCls = (name: string, hasError: boolean) => [
    'w-full rounded-xl border bg-[var(--bg)] px-4 py-3 pl-11 text-sm',
    'text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]',
    'transition-all duration-200',
    hasError
      ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
      : focused === name
        ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
        : 'border-[var(--border)] hover:border-[var(--text-muted)]',
  ].join(' ');

  const iconCls = (name: string) => [
    'absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200',
    focused === name ? 'text-[#6C2BD9]' : 'text-[var(--text-muted)]',
  ].join(' ');

  // ── Telegram tasdiqlash ekrani ────────────────────────────────────────────
  if (telegramBotUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4 py-8">
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full opacity-10 blur-3xl"
            style={{ background: 'radial-gradient(circle, #2AABEE, transparent)' }} />
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #2AABEE, #229ED9)' }}
            >
              <Send className="w-9 h-9 text-white" />
            </motion.div>

            <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Telegram tasdiqlash</h2>
            <p className="text-sm text-[var(--text-muted)] mb-1">
              <span className="font-semibold text-[var(--text-primary)]">{form.email}</span> ga email kodi yuborildi.
            </p>
            <p className="text-sm text-[var(--text-muted)] mb-7">
              Telegram orqali ham olish uchun botni ishga tushiring:
            </p>

            <div className="text-left space-y-2.5 mb-7 p-4 rounded-2xl bg-[var(--bg)]">
              {[
                'Quyidagi tugmani bosib botni oching',
                '"📱 Telefon raqamni ulash" tugmasini bosing',
                'Tasdiqlash kodini Telegramdan oling',
              ].map((text, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 + 0.2 }}
                  className="flex items-start gap-3"
                >
                  <span className="w-5 h-5 rounded-full bg-[#2AABEE]/20 text-[#2AABEE] text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-sm text-[var(--text-secondary)]">{text}</span>
                </motion.div>
              ))}
            </div>

            <a href={telegramBotUrl} target="_blank" rel="noopener noreferrer" className="block mb-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="w-full py-3.5 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg, #2AABEE, #229ED9)' }}
              >
                <Send className="w-4 h-4" />
                Telegram botni ochish
              </motion.button>
            </a>

            <button
              onClick={() => router.push(`/auth/verify?email=${encodeURIComponent(form.email)}`)}
              className="w-full py-3 rounded-xl text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border)] hover:border-[#6C2BD9]/40 transition-colors"
            >
              Email kodini kiritish →
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── Asosiy forma ─────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen flex bg-[var(--bg)]">

      {/* Chap panel — desktop */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden flex-col items-center justify-center p-12"
        style={{ background: 'linear-gradient(145deg, #0F0F1A 0%, #1a0a35 50%, #0a1535 100%)' }}>
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute bottom-1/3 right-1/4 w-56 h-56 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2563EB, transparent)' }} />

        <div className="relative z-10 text-center">
          <Link href="/" className="inline-flex items-center gap-3 mb-10">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">CareerMind</span>
          </Link>

          <h2 className="text-2xl font-bold text-white mb-3">Hisob yarating</h2>
          <p className="text-white/50 text-sm mb-10 leading-relaxed">
            AI yordamchisi bilan til o'rganing.<br />
            Bepul boshlang, istalgan vaqt.
          </p>

          {/* Afzalliklar */}
          <div className="space-y-4 text-left">
            {[
              { icon: '🤖', title: 'AI Assistant', desc: 'Har kurs uchun maxsus AI yordamchi' },
              { icon: '🔥', title: 'Streak tizimi', desc: 'Kunlik maqsad va motivatsiya' },
              { icon: '🏆', title: 'Sertifikat', desc: "Kurs tugagach PDF sertifikat olasiz" },
              { icon: '📱', title: 'Telegram', desc: 'Barcha xabarnomalar Telegram orqali' },
            ].map(({ icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 + 0.15 }}
                className="flex items-center gap-3 p-3.5 rounded-2xl border border-white/10"
                style={{ background: 'rgba(255,255,255,0.05)' }}
              >
                <span className="text-xl flex-shrink-0">{icon}</span>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-white/45">{desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* O'ng — forma */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md"
        >
          {/* Mobil logo */}
          <div className="lg:hidden text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 font-bold text-xl">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="text-[var(--text-primary)]">CareerMind</span>
            </Link>
          </div>

          <div className="mb-7">
            <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Hisob yarating</h1>
            <p className="text-[var(--text-muted)] text-sm">Bepul ro'yxatdan o'ting</p>
          </div>

          <form onSubmit={handleSubmit} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 space-y-5">

            {/* To'liq ism */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[var(--text-secondary)]">To'liq ism</label>
              <div className="relative">
                <span className={iconCls('name')}><User className="w-4 h-4" /></span>
                <input
                  type="text"
                  placeholder="Sardor Aliyev"
                  value={form.fullName}
                  onChange={(e) => set('fullName', e.target.value)}
                  onFocus={() => setFocused('name')}
                  onBlur={() => setFocused(null)}
                  autoComplete="name"
                  className={inputCls('name', !!errors.fullName)}
                />
              </div>
              <AnimatePresence>
                {errors.fullName && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs text-red-500">{errors.fullName}</motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[var(--text-secondary)]">Email</label>
              <div className="relative">
                <span className={iconCls('email')}><Mail className="w-4 h-4" /></span>
                <input
                  type="email"
                  placeholder="email@example.com"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                  autoComplete="email"
                  className={inputCls('email', !!errors.email)}
                />
              </div>
              <AnimatePresence>
                {errors.email && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs text-red-500">{errors.email}</motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Parol */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-[var(--text-secondary)]">Parol</label>
              <div className="relative">
                <span className={iconCls('pass')}><Lock className="w-4 h-4" /></span>
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Kamida 8 ta belgi"
                  value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  onFocus={() => setFocused('pass')}
                  onBlur={() => setFocused(null)}
                  autoComplete="new-password"
                  className={inputCls('pass', !!errors.password) + ' pr-11'}
                />
                <button type="button" tabIndex={-1} onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <StrengthBar password={form.password} />
              <AnimatePresence>
                {errors.password && (
                  <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="text-xs text-red-500">{errors.password}</motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* Telegram OTP toggle */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => { setUseTelegram(v => !v); set('phoneNumber', ''); }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all"
                style={{
                  background: useTelegram ? 'rgba(42,171,238,0.08)' : 'rgba(255,255,255,0.02)',
                  borderColor: useTelegram ? 'rgba(42,171,238,0.4)' : 'var(--border)',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: useTelegram ? 'rgba(42,171,238,0.2)' : 'rgba(255,255,255,0.05)' }}>
                    <Send className="w-4 h-4" style={{ color: useTelegram ? '#2AABEE' : 'var(--text-muted)' }} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-[var(--text-primary)]">Telegram orqali tasdiqlash</p>
                    <p className="text-xs text-[var(--text-muted)]">OTP kod rasmiy bot orqali yuboriladi</p>
                  </div>
                </div>
                <div className="w-10 h-6 rounded-full relative transition-all flex-shrink-0"
                  style={{ background: useTelegram ? '#2AABEE' : 'rgba(255,255,255,0.1)' }}>
                  <div className="w-4 h-4 rounded-full bg-white absolute top-1 transition-all"
                    style={{ left: useTelegram ? '22px' : '4px' }} />
                </div>
              </button>

              <AnimatePresence>
                {useTelegram && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-1.5 pt-1">
                      <label className="text-sm font-medium text-[var(--text-secondary)]">
                        Telefon raqam <span className="text-red-400">*</span>
                      </label>
                      <div className="flex">
                        <div className={[
                          'flex items-center gap-1.5 px-3 rounded-l-xl border border-r-0 bg-[var(--bg)] text-sm font-medium text-[var(--text-secondary)] select-none whitespace-nowrap transition-colors duration-200',
                          focused === 'phone' ? 'border-[#2AABEE]' : errors.phoneNumber ? 'border-red-500' : 'border-[var(--border)]',
                        ].join(' ')}>
                          <span>🇺🇿</span>
                          <span>+998</span>
                        </div>
                        <input
                          type="tel"
                          inputMode="numeric"
                          placeholder="90 123 45 67"
                          value={form.phoneNumber}
                          onChange={handlePhoneChange}
                          onFocus={() => setFocused('phone')}
                          onBlur={() => setFocused(null)}
                          autoComplete="tel"
                          className={[
                            'flex-1 rounded-r-xl border bg-[var(--bg)] px-4 py-3 text-sm',
                            'text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]',
                            'transition-all duration-200',
                            errors.phoneNumber
                              ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
                              : focused === 'phone'
                                ? 'border-[#2AABEE] ring-2 ring-[#2AABEE]/20'
                                : 'border-[var(--border)] hover:border-[var(--text-muted)]',
                          ].join(' ')}
                        />
                      </div>
                      <AnimatePresence>
                        {errors.phoneNumber ? (
                          <motion.p key="err" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                            className="text-xs text-red-500">{errors.phoneNumber}</motion.p>
                        ) : form.phoneNumber ? (
                          <motion.p key="hint" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                            className="text-xs flex items-center gap-1" style={{ color: '#2AABEE' }}>
                            <Send className="w-3 h-3" /> OTP Telegram bot orqali yuboriladi
                          </motion.p>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              disabled={loading}
              whileHover={!loading ? { scale: 1.02 } : {}}
              whileTap={!loading ? { scale: 0.97 } : {}}
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-1"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
            >
              {loading ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                    className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                  />
                  Ro'yxatdan o'tilmoqda...
                </>
              ) : (
                <>
                  Ro'yxatdan o'tish
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[var(--border)]" />
              <span className="text-xs text-[var(--text-muted)]">yoki</span>
              <div className="flex-1 h-px bg-[var(--border)]" />
            </div>

            {/* Google */}
            <motion.a
              href={`${process.env.NEXT_PUBLIC_API_URL}/auth/oauth/google`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface)] text-sm font-medium text-[var(--text-primary)] transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
                <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
                <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
              </svg>
              Google orqali ro'yxatdan o'tish
            </motion.a>
          </form>

          <p className="text-center text-sm text-[var(--text-muted)] mt-5">
            Hisobingiz bormi?{' '}
            <Link href="/auth/login" className="text-[#6C2BD9] font-semibold hover:underline">
              Kirish
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
