'use client';

import { useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, XCircle, Clock, ArrowRight, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';
import Navbar from '../../../components/layout/navbar';
import { Skeleton } from '../../../components/ui/skeleton';

export default function PaymentResultPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();

  const paymentId = searchParams.get('id');
  const urlStatus = searchParams.get('status'); // 'failed' yoki null

  useEffect(() => {
    if (!user) router.replace('/auth/login');
  }, [user, router]);

  // Polling interval: PENDING bo'lsa 5 soniyada bir qayta so'rov
  const {
    data: payment,
    isLoading,
    refetch,
    failureCount,
  } = useQuery({
    queryKey: ['payment', paymentId],
    queryFn: () => api.get(`/payments/${paymentId}`).then(r => r.data),
    enabled: !!paymentId && !!user,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'PENDING' || (!status && failureCount < 3)) return 5000;
      return false;
    },
    retry: 3,
  });

  if (!paymentId) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <p className="text-[var(--text-muted)]">To'lov ID topilmadi</p>
      </div>
    );
  }

  const status = payment?.status ?? (urlStatus === 'failed' ? 'FAILED' : null);

  const renderContent = () => {
    /* ─── Loading / skeleton ─── */
    if (isLoading || (!status && failureCount < 3)) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-24 w-24 rounded-full mx-auto" />
          <Skeleton className="h-8 w-64 mx-auto rounded-xl" />
          <Skeleton className="h-4 w-48 mx-auto rounded-xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      );
    }

    /* ─── PAID ─── */
    if (status === 'PAID') {
      const courseId = payment?.courseId;
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-5"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
            className="w-24 h-24 rounded-full flex items-center justify-center mx-auto"
            style={{ background: 'rgba(16,185,129,0.15)', border: '2px solid rgba(16,185,129,0.4)' }}
          >
            <CheckCircle2 className="w-12 h-12" style={{ color: '#10B981' }} />
          </motion.div>

          <div>
            <h1 className="text-2xl font-bold text-white mb-2">To'lov muvaffaqiyatli!</h1>
            {payment?.course?.title && (
              <p className="text-[var(--text-muted)] text-sm">
                "{payment.course.title}" kursiga kirish ochildi
              </p>
            )}
            <p className="text-[var(--text-muted)] text-xs mt-1">
              Summa: {Number(payment?.amount ?? 0).toLocaleString('uz-UZ')} so'm
            </p>
          </div>

          <div className="h-px bg-[var(--border)]" />

          <Link href={courseId ? `/courses/${courseId}` : '/my-courses'}>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}
            >
              Kursni boshlash <ArrowRight className="w-4 h-4" />
            </motion.button>
          </Link>
          <Link href="/my-courses" className="block text-sm text-[var(--text-muted)] hover:text-white transition-colors">
            Barcha kurslarimga o'tish
          </Link>
        </motion.div>
      );
    }

    /* ─── PENDING ─── */
    if (status === 'PENDING') {
      return (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-5"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 3, ease: 'linear' }}
            className="w-24 h-24 rounded-full flex items-center justify-center mx-auto"
            style={{ background: 'rgba(245,158,11,0.12)', border: '2px solid rgba(245,158,11,0.3)' }}
          >
            <Clock className="w-12 h-12" style={{ color: '#F59E0B' }} />
          </motion.div>

          <div>
            <h1 className="text-2xl font-bold text-white mb-2">To'lov tasdiqlanmoqda...</h1>
            <p className="text-[var(--text-muted)] text-sm">
              To'lov protsessori javobini kutmoqda. Sahifa avtomatik yangilanadi.
            </p>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)]">
            <motion.div
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="w-1.5 h-1.5 rounded-full bg-yellow-400"
            />
            Har 5 soniyada tekshirilmoqda
          </div>

          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-white transition-colors mx-auto"
          >
            <RefreshCw className="w-4 h-4" /> Hozir tekshirish
          </button>
        </motion.div>
      );
    }

    /* ─── FAILED / CANCELLED / default ─── */
    const courseId = payment?.courseId;
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center space-y-5"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
          className="w-24 h-24 rounded-full flex items-center justify-center mx-auto"
          style={{ background: 'rgba(239,68,68,0.12)', border: '2px solid rgba(239,68,68,0.3)' }}
        >
          <XCircle className="w-12 h-12" style={{ color: '#EF4444' }} />
        </motion.div>

        <div>
          <h1 className="text-2xl font-bold text-white mb-2">To'lov amalga oshmadi</h1>
          <p className="text-[var(--text-muted)] text-sm">
            {status === 'CANCELLED'
              ? 'To\'lov bekor qilindi.'
              : 'To\'lov jarayonida xato yuz berdi. Qayta urinib ko\'ring.'}
          </p>
        </div>

        <div className="h-px bg-[var(--border)]" />

        {courseId ? (
          <Link href={`/courses/${courseId}`}>
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
            >
              <RefreshCw className="w-4 h-4" /> Qayta urinish
            </motion.button>
          </Link>
        ) : (
          <Link href="/courses">
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
            >
              Kurslarga qaytish
            </motion.button>
          </Link>
        )}
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)] px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-3xl border border-[var(--border)] p-8"
          style={{
            background: 'var(--surface)',
            boxShadow: '0 16px 60px rgba(108,43,217,0.12)',
          }}
        >
          {renderContent()}
        </motion.div>
      </div>
    </div>
  );
}
