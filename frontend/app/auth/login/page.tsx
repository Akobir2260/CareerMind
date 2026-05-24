'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, BookOpen, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [shake, setShake] = useState(false);
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [focused, setFocused] = useState<string | null>(null);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.email) e.email = 'Email kiritilmadi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Email noto'g'ri formatda";
    if (!form.password) e.password = 'Parol kiritilmadi';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      setAuth(data.user, data.accessToken);
      toast.success(`Xush kelibsiz, ${data.user.fullName}!`);
      router.push('/dashboard');
    } catch (err: any) {
      setShake(true);
      setTimeout(() => setShake(false), 600);
      const msg = err.response?.data?.message;
      toast.error(typeof msg === 'string' ? msg : "Email yoki parol noto'g'ri");
    } finally {
      setLoading(false);
    }
  };

  const inputBase = (name: string, hasError: boolean) => [
    'w-full rounded-xl border bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text-primary)] outline-none pl-11',
    'placeholder:text-[var(--text-muted)] transition-all duration-200',
    hasError
      ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
      : focused === name
        ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
        : 'border-[var(--border)] hover:border-[var(--text-muted)]',
  ].join(' ');

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">

      {/* Left decorative panel — desktop only */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden flex-col items-center justify-center p-12"
        style={{ background: 'linear-gradient(145deg, #0F0F1A 0%, #1a0a35 50%, #0a1535 100%)' }}>

        {/* Orbs */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute bottom-1/3 right-1/4 w-56 h-56 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2563EB, transparent)' }} />

        <div className="relative z-10 text-center">
          {/* Logo */}
          <Link href="/" className="inline-flex items-center gap-3 mb-12">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">CareerMind</span>
          </Link>

          {/* Stats */}
          <div className="space-y-6 mb-12">
            {[
              { icon: '🎓', value: '10,000+', label: 'Talabalar' },
              { icon: '📚', value: '50+', label: 'Kurslar' },
              { icon: '⭐', value: '4.9/5', label: 'O\'rtacha reyting' },
            ].map(({ icon, value, label }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 + 0.2 }}
                className="flex items-center gap-4 p-4 rounded-2xl border border-white/10"
                style={{ background: 'rgba(255,255,255,0.05)' }}
              >
                <span className="text-2xl">{icon}</span>
                <div className="text-left">
                  <p className="text-xl font-bold text-white">{value}</p>
                  <p className="text-xs text-white/50">{label}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <p className="text-white/40 text-xs leading-relaxed max-w-xs">
            AI yordamchisi bilan til o'rganing.<br />
            Har kurs o'ziga xos assistant bilan keladi.
          </p>
        </div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 font-bold text-xl">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="text-[var(--text-primary)]">CareerMind</span>
            </Link>
          </div>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Xush kelibsiz!</h1>
            <p className="text-[var(--text-muted)] text-sm">Davom etish uchun hisobingizga kiring</p>
          </div>

          {/* Card */}
          <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm">
            <motion.form
              onSubmit={handleSubmit}
              animate={shake ? { x: [-6, 6, -4, 4, -2, 2, 0] } : {}}
              transition={{ duration: 0.45 }}
              className="space-y-5"
            >
              {/* Email */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-[var(--text-secondary)]">Email</label>
                <div className="relative">
                  <span className={[
                    'absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200',
                    focused === 'email' ? 'text-[#6C2BD9]' : 'text-[var(--text-muted)]',
                  ].join(' ')}>
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={form.email}
                    onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: '' }); }}
                    onFocus={() => setFocused('email')}
                    onBlur={() => setFocused(null)}
                    autoComplete="email"
                    className={inputBase('email', !!errors.email)}
                  />
                </div>
                <AnimatePresence>
                  {errors.email && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-red-500"
                    >
                      {errors.email}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-[var(--text-secondary)]">Parol</label>
                  <Link
                    href="/auth/forgot-password"
                    className="text-xs text-[#6C2BD9] hover:underline"
                  >
                    Parolni unutdingizmi?
                  </Link>
                </div>
                <div className="relative">
                  <span className={[
                    'absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200',
                    focused === 'password' ? 'text-[#6C2BD9]' : 'text-[var(--text-muted)]',
                  ].join(' ')}>
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({ ...errors, password: '' }); }}
                    onFocus={() => setFocused('password')}
                    onBlur={() => setFocused(null)}
                    autoComplete="current-password"
                    className={inputBase('password', !!errors.password) + ' pr-11'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
                    tabIndex={-1}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <AnimatePresence>
                  {errors.password && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-red-500"
                    >
                      {errors.password}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={!loading ? { scale: 1.02 } : {}}
                whileTap={!loading ? { scale: 0.97 } : {}}
                className="w-full py-3.5 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-opacity mt-2"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                {loading ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                      className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                    />
                    Kirilmoqda...
                  </>
                ) : (
                  <>
                    Kirish
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </motion.form>

            {/* Divider */}
            <div className="flex items-center gap-3 my-6">
              <div className="flex-1 h-px bg-[var(--border)]" />
              <span className="text-xs text-[var(--text-muted)]">yoki</span>
              <div className="flex-1 h-px bg-[var(--border)]" />
            </div>

            {/* Google OAuth */}
            <motion.a
              href={`${process.env.NEXT_PUBLIC_API_URL}/auth/oauth/google`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-3 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface)] text-sm font-medium text-[var(--text-primary)] transition-colors"
            >
              {/* Google SVG icon */}
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
                <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
                <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
              </svg>
              Google orqali kirish
            </motion.a>
          </div>

          <p className="text-center text-sm text-[var(--text-muted)] mt-5">
            Hisobingiz yo'qmi?{' '}
            <Link href="/auth/register" className="text-[#6C2BD9] font-semibold hover:underline">
              Bepul ro'yxatdan o'ting
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
