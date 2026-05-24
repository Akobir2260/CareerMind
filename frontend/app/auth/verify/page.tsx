'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { Mail, RotateCcw, CheckCircle, Send } from 'lucide-react';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;

function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const { setAuth } = useAuthStore();

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submitOtp = useCallback(async (code: string) => {
    if (code.length < OTP_LENGTH) return;
    setLoading(true);
    try {
      const { data } = await api.post('/auth/verify-email', { email, otp: code });
      setSuccess(true);
      await new Promise((r) => setTimeout(r, 1200));
      if (data.accessToken) {
        setAuth(data.user, data.accessToken);
        router.push('/dashboard');
      } else {
        router.push('/auth/login');
      }
    } catch (err: any) {
      setShake(true);
      setTimeout(() => setShake(false), 600);
      toast.error(err.response?.data?.message ?? "Kod noto'g'ri yoki muddati o'tgan");
      setOtp(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } finally {
      setLoading(false);
    }
  }, [email, router, setAuth]);

  const handleChange = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
    // Auto-submit when last digit entered
    if (val && idx === OTP_LENGTH - 1) {
      const code = [...next].join('');
      if (code.length === OTP_LENGTH) submitOtp(code);
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace') {
      if (otp[idx]) {
        const next = [...otp];
        next[idx] = '';
        setOtp(next);
      } else if (idx > 0) {
        inputRefs.current[idx - 1]?.focus();
      }
    }
    if (e.key === 'ArrowLeft' && idx > 0) inputRefs.current[idx - 1]?.focus();
    if (e.key === 'ArrowRight' && idx < OTP_LENGTH - 1) inputRefs.current[idx + 1]?.focus();
  };

  // Paste support: paste 6-digit code
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!text) return;
    const next = Array(OTP_LENGTH).fill('');
    text.split('').forEach((d, i) => { next[i] = d; });
    setOtp(next);
    const focusIdx = Math.min(text.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
    if (text.length === OTP_LENGTH) submitOtp(text);
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      await api.post('/auth/resend-otp', { email });
      toast.success('Yangi kod yuborildi!');
      setCooldown(RESEND_COOLDOWN);
      setOtp(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Qayta yuborishda xato');
    } finally {
      setResending(false);
    }
  };

  const filledCount = otp.filter(Boolean).length;
  const progress = (filledCount / OTP_LENGTH) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] px-4 py-8">

      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full opacity-10 blur-3xl"
          style={{ background: 'radial-gradient(circle, #2563EB, transparent)' }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Success state */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-3xl"
              style={{ background: 'var(--surface)' }}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="w-24 h-24 rounded-full flex items-center justify-center mb-6"
                style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
              >
                <CheckCircle className="w-12 h-12 text-white" />
              </motion.div>
              <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-2">Tasdiqlandi!</h2>
              <p className="text-sm text-[var(--text-muted)]">Sahifaga yo'naltirilmoqda...</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Icon header */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-5"
            style={{ background: 'linear-gradient(135deg, #6C2BD9 0%, #2563EB 100%)' }}
          >
            <Mail className="w-9 h-9 text-white" />
          </motion.div>

          <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-2">
            Emailni tasdiqlang
          </h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            <span className="font-semibold text-[var(--text-primary)]">{email}</span>
            {' '}manziliga{' '}
            <span className="font-semibold text-[#6C2BD9]">6 raqamli kod</span> yuborildi
          </p>
        </div>

        {/* Card */}
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-lg relative overflow-hidden">

          {/* Progress bar top */}
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-[var(--border)]">
            <motion.div
              className="h-full"
              style={{ background: 'linear-gradient(90deg, #6C2BD9, #2563EB)' }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.2 }}
            />
          </div>

          {/* OTP inputs */}
          <motion.div
            animate={shake ? { x: [-8, 8, -6, 6, -4, 4, 0] } : {}}
            transition={{ duration: 0.5 }}
            className="flex gap-2.5 justify-center mb-8"
            onPaste={handlePaste}
          >
            {otp.map((digit, i) => (
              <motion.div
                key={i}
                animate={digit ? { scale: [1, 1.08, 1] } : {}}
                transition={{ duration: 0.15 }}
              >
                <input
                  ref={(el) => { inputRefs.current[i] = el; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  disabled={loading || success}
                  className={[
                    'w-12 h-14 text-center text-2xl font-bold rounded-xl border-2 outline-none',
                    'bg-[var(--bg)] text-[var(--text-primary)]',
                    'transition-all duration-150',
                    digit
                      ? 'border-[#6C2BD9] bg-[#6C2BD9]/8 text-[#6C2BD9] shadow-[0_0_12px_rgba(108,43,217,0.25)]'
                      : 'border-[var(--border)] focus:border-[#6C2BD9] focus:ring-2 focus:ring-[#6C2BD9]/20',
                    shake ? 'border-red-500' : '',
                  ].join(' ')}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* Verify button */}
          <motion.button
            whileHover={!loading && filledCount === OTP_LENGTH ? { scale: 1.02 } : {}}
            whileTap={!loading && filledCount === OTP_LENGTH ? { scale: 0.97 } : {}}
            onClick={() => submitOtp(otp.join(''))}
            disabled={loading || filledCount < OTP_LENGTH || success}
            className={[
              'w-full py-3.5 rounded-xl font-bold text-white text-sm transition-all duration-200',
              filledCount === OTP_LENGTH && !loading
                ? 'opacity-100 cursor-pointer'
                : 'opacity-40 cursor-not-allowed',
            ].join(' ')}
            style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
          >
            {loading
              ? <span className="flex items-center justify-center gap-2">
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                    className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                  />
                  Tekshirilmoqda...
                </span>
              : 'Tasdiqlash'
            }
          </motion.button>

          {/* Resend */}
          <div className="mt-5 text-center">
            <AnimatePresence mode="wait">
              {cooldown > 0 ? (
                <motion.p
                  key="cooldown"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-sm text-[var(--text-muted)] flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Qayta yuborish mumkin:{' '}
                  <span className="font-semibold tabular-nums text-[#6C2BD9]">{cooldown}s</span>
                </motion.p>
              ) : (
                <motion.button
                  key="resend"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={handleResend}
                  disabled={resending}
                  className="text-sm text-[var(--text-muted)] hover:text-[#6C2BD9] transition-colors flex items-center justify-center gap-1.5 mx-auto disabled:opacity-50"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                  {resending ? 'Yuborilmoqda...' : 'Kodni qayta yuborish'}
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Telegram hint */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 rounded-xl border border-[#2AABEE]/20 bg-[#2AABEE]/5 px-4 py-3 flex items-start gap-3"
        >
          <Send className="w-4 h-4 text-[#2AABEE] flex-shrink-0 mt-0.5" />
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Telefon raqam kiritgan bo'lsangiz — kod{' '}
            <span className="text-[#2AABEE] font-medium">Telegram</span> orqali ham keladi.
            Botni hali ishga tushirmagan bo'lsangiz,{' '}
            <span className="text-[var(--text-secondary)]">ro'yxatdan o'tish sahifasida ko'rsatilgan havolani bosing.</span>
          </p>
        </motion.div>

        {/* Change email */}
        <p className="text-center text-xs text-[var(--text-muted)] mt-4">
          Email noto'g'rimi?{' '}
          <a href="/auth/register" className="text-[#6C2BD9] hover:underline font-medium">
            Qaytib o'zgartirish
          </a>
        </p>
      </motion.div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense>
      <VerifyForm />
    </Suspense>
  );
}
