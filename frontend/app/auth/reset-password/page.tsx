'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../lib/api';

function StrengthBar({ password }: { password: string }) {
  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  const colors = ['', '#EF4444', '#F59E0B', '#3B82F6', '#10B981'];
  const labels = ['', 'Juda zaif', 'Zaif', 'O\'rtacha', 'Kuchli'];

  if (!password) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-2"
    >
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className="flex-1 h-1 rounded-full overflow-hidden bg-[var(--border)]"
          >
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: score >= i ? '100%' : '0%' }}
              transition={{ duration: 0.3 }}
              style={{ background: colors[score] }}
            />
          </motion.div>
        ))}
      </div>
      <p className="text-xs" style={{ color: colors[score] }}>
        {labels[score]}
      </p>
    </motion.div>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const confirmError = confirm && password !== confirm ? "Parollar mos emas" : '';
  const valid = password.length >= 8 && password === confirm && !!token;

  const handleSubmit = async () => {
    if (!valid) return;
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, newPassword: password });
      setDone(true);
      setTimeout(() => router.push('/auth/login'), 2500);
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Xato yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="w-full max-w-md text-center">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">Havola yaroqsiz</h2>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            Parol tiklash havolasi noto'g'ri yoki muddati o'tgan.
          </p>
          <Link href="/auth/forgot-password">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="w-full py-3.5 rounded-xl font-bold text-white text-sm"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
            >
              Qayta so'rash
            </motion.button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      {/* Back */}
      <Link
        href="/auth/login"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors mb-6 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        Kirish sahifasiga
      </Link>

      <AnimatePresence mode="wait">
        {/* ── Success state ── */}
        {done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
            >
              <CheckCircle className="w-10 h-10 text-white" />
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-3">Parol yangilandi!</h2>
              <p className="text-sm text-[var(--text-muted)] mb-2">Yangi parolingiz muvaffaqiyatli saqlandi.</p>
              <p className="text-xs text-[var(--text-muted)]">Kirish sahifasiga yo'naltirilmoqda...</p>
              <div className="mt-6 h-1 rounded-full bg-[var(--border)] overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 2.5, ease: 'linear' }}
                  style={{ background: 'linear-gradient(90deg, #10B981, #059669)' }}
                />
              </div>
            </motion.div>
          </motion.div>
        ) : (
          /* ── Form state ── */
          <motion.div
            key="form"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <div className="mb-8">
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                <ShieldCheck className="w-7 h-7 text-white" />
              </motion.div>
              <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Yangi parol</h1>
              <p className="text-sm text-[var(--text-muted)]">Xavfsiz yangi parol o'rnating</p>
            </div>

            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 space-y-5">

              {/* New password */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-[var(--text-secondary)]">Yangi parol</label>
                <div className="relative">
                  <span className={[
                    'absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200',
                    focused === 'pass' ? 'text-[#6C2BD9]' : 'text-[var(--text-muted)]',
                  ].join(' ')}>
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showPass ? 'text' : 'password'}
                    placeholder="Kamida 8 ta belgi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocused('pass')}
                    onBlur={() => setFocused(null)}
                    autoComplete="new-password"
                    className={[
                      'w-full rounded-xl border bg-[var(--bg)] px-4 py-3 pl-11 pr-11 text-sm',
                      'text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]',
                      'transition-all duration-200',
                      focused === 'pass'
                        ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
                        : 'border-[var(--border)] hover:border-[var(--text-muted)]',
                    ].join(' ')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <StrengthBar password={password} />
              </div>

              {/* Confirm password */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-[var(--text-secondary)]">Parolni tasdiqlang</label>
                <div className="relative">
                  <span className={[
                    'absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200',
                    focused === 'confirm' ? (confirmError ? 'text-red-500' : 'text-[#6C2BD9]') : 'text-[var(--text-muted)]',
                  ].join(' ')}>
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    onFocus={() => setFocused('confirm')}
                    onBlur={() => setFocused(null)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                    autoComplete="new-password"
                    className={[
                      'w-full rounded-xl border bg-[var(--bg)] px-4 py-3 pl-11 pr-11 text-sm',
                      'text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]',
                      'transition-all duration-200',
                      confirmError
                        ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
                        : confirm && !confirmError
                          ? 'border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20'
                          : focused === 'confirm'
                            ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
                            : 'border-[var(--border)] hover:border-[var(--text-muted)]',
                    ].join(' ')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    tabIndex={-1}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <AnimatePresence>
                  {confirmError && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-red-500"
                    >
                      {confirmError}
                    </motion.p>
                  )}
                  {confirm && !confirmError && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-[#10B981] flex items-center gap-1"
                    >
                      <CheckCircle className="w-3 h-3" /> Parollar mos keladi
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Submit */}
              <motion.button
                onClick={handleSubmit}
                disabled={!valid || loading}
                whileHover={valid && !loading ? { scale: 1.02 } : {}}
                whileTap={valid && !loading ? { scale: 0.97 } : {}}
                className="w-full py-3.5 rounded-xl font-bold text-white text-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                {loading ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                      className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                    />
                    Saqlanmoqda...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Parolni yangilash
                  </>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4 py-8">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 right-1/3 w-72 h-72 rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute bottom-1/4 left-1/3 w-56 h-56 rounded-full opacity-8 blur-3xl"
          style={{ background: 'radial-gradient(circle, #10B981, transparent)' }} />
      </div>
      <div className="relative z-10 w-full flex justify-center">
        <Suspense>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
