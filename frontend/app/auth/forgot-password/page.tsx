'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Send, CheckCircle, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState('');

  const validate = () => {
    if (!email) { setError('Email kiritilmadi'); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError("Email noto'g'ri formatda"); return false; }
    setError('');
    return true;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
      startCooldown();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Xato yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const startCooldown = () => {
    setResendCooldown(60);
    const tick = setInterval(() => {
      setResendCooldown((c) => {
        if (c <= 1) { clearInterval(tick); return 0; }
        return c - 1;
      });
    }, 1000);
  };

  const resend = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      toast.success('Havola qayta yuborildi!');
      startCooldown();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Xato yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4 py-8">

      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/3 left-1/3 w-80 h-80 rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute bottom-1/3 right-1/3 w-60 h-60 rounded-full opacity-8 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2563EB, transparent)' }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Back link */}
        <Link
          href="/auth/login"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors mb-6 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Kirish sahifasiga
        </Link>

        <AnimatePresence mode="wait">
          {/* ── Sent state ── */}
          {sent ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"
            >
              {/* Animated check */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
                className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
              >
                <CheckCircle className="w-10 h-10 text-white" />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-3">
                  Havola yuborildi!
                </h2>
                <p className="text-[var(--text-muted)] text-sm leading-relaxed mb-2">
                  <span className="font-semibold text-[var(--text-primary)]">{email}</span>{' '}
                  manziliga parol tiklash havolasi yuborildi.
                </p>
                <p className="text-[var(--text-muted)] text-xs mb-8">
                  Email kelmadimi? Spam papkasini tekshiring.
                </p>

                {/* Resend */}
                <div className="mb-4">
                  <AnimatePresence mode="wait">
                    {resendCooldown > 0 ? (
                      <motion.p
                        key="cd"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="text-sm text-[var(--text-muted)] flex items-center justify-center gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Qayta yuborish:{' '}
                        <span className="font-semibold tabular-nums text-[#6C2BD9]">{resendCooldown}s</span>
                      </motion.p>
                    ) : (
                      <motion.button
                        key="btn"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={resend}
                        disabled={loading}
                        className="text-sm text-[#6C2BD9] hover:underline flex items-center justify-center gap-1.5 mx-auto disabled:opacity-50"
                      >
                        <RotateCcw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                        Qayta yuborish
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>

                <Link href="/auth/login">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="w-full py-3.5 rounded-xl font-bold text-white text-sm"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                  >
                    Kirish sahifasiga qaytish
                  </motion.button>
                </Link>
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
              {/* Header */}
              <div className="mb-8">
                <motion.div
                  animate={{ rotate: [0, -8, 8, -4, 4, 0] }}
                  transition={{ duration: 2, delay: 0.5 }}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                >
                  <Mail className="w-7 h-7 text-white" />
                </motion.div>
                <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Parolni tiklash</h1>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Emailingizni kiriting — parol tiklash havolasini yuboramiz
                </p>
              </div>

              <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8">
                <div className="space-y-5">
                  {/* Email input */}
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-[var(--text-secondary)]">Email</label>
                    <div className="relative">
                      <span className={[
                        'absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200',
                        focused ? 'text-[#6C2BD9]' : 'text-[var(--text-muted)]',
                      ].join(' ')}>
                        <Mail className="w-4 h-4" />
                      </span>
                      <input
                        type="email"
                        placeholder="email@example.com"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); setError(''); }}
                        onFocus={() => setFocused(true)}
                        onBlur={() => setFocused(false)}
                        onKeyDown={(e) => e.key === 'Enter' && submit()}
                        autoComplete="email"
                        className={[
                          'w-full rounded-xl border bg-[var(--bg)] px-4 py-3 pl-11 text-sm',
                          'text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]',
                          'transition-all duration-200',
                          error
                            ? 'border-red-500 focus:ring-2 focus:ring-red-500/20'
                            : focused
                              ? 'border-[#6C2BD9] ring-2 ring-[#6C2BD9]/20'
                              : 'border-[var(--border)] hover:border-[var(--text-muted)]',
                        ].join(' ')}
                      />
                    </div>
                    <AnimatePresence>
                      {error && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-xs text-red-500"
                        >
                          {error}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Submit */}
                  <motion.button
                    onClick={submit}
                    disabled={loading || !email}
                    whileHover={!loading && email ? { scale: 1.02 } : {}}
                    whileTap={!loading && email ? { scale: 0.97 } : {}}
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
                        Yuborilmoqda...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Havola yuborish
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
