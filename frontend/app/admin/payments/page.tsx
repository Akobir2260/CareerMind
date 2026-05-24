'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';
import Navbar from '../../../components/layout/navbar';
import { Skeleton } from '../../../components/ui/skeleton';

const LIMIT = 20;

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  PENDING:   { bg: 'rgba(245,158,11,0.15)',  color: '#FBBF24', label: 'Kutilmoqda' },
  PAID:      { bg: 'rgba(16,185,129,0.15)',  color: '#34D399', label: "To'langan" },
  FAILED:    { bg: 'rgba(239,68,68,0.15)',   color: '#F87171', label: 'Xato' },
  CANCELLED: { bg: 'rgba(107,114,128,0.15)', color: '#9CA3AF', label: 'Bekor' },
  REFUNDED:  { bg: 'rgba(37,99,235,0.15)',   color: '#60A5FA', label: 'Qaytarildi' },
};

const STATUS_FILTERS = [
  { value: '',          label: 'Barchasi' },
  { value: 'PAID',      label: "To'langan" },
  { value: 'PENDING',   label: 'Kutilmoqda' },
  { value: 'FAILED',    label: 'Xato' },
  { value: 'CANCELLED', label: 'Bekor' },
];

export default function AdminPaymentsPage() {
  const { user }        = useAuthStore();
  const router          = useRouter();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (user === null) { router.replace('/auth/login'); return; }
    if (user && user.role !== 'ADMIN') router.replace('/dashboard');
  }, [user, router]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payments', statusFilter, page],
    queryFn: () =>
      api.get('/payments/admin/all', {
        params: { page, limit: LIMIT, status: statusFilter || undefined },
      }).then(r => r.data),
    enabled: user?.role === 'ADMIN',
  });

  if (!user || user.role !== 'ADMIN') return null;

  const items      = data?.items ?? [];
  const total      = data?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <Link href="/admin" className="inline-flex items-center gap-2 text-sm text-[var(--text-muted)] hover:text-white transition-colors mb-4">
            <ArrowLeft className="w-4 h-4" /> Admin panelga qaytish
          </Link>
          <h1 className="text-2xl font-bold text-white">To'lovlar</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{total.toLocaleString()} ta to'lov</p>
        </motion.div>

        {/* Status filter */}
        <div className="flex gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)] w-fit mb-6">
          {STATUS_FILTERS.map(s => (
            <button
              key={s.value}
              onClick={() => { setStatusFilter(s.value); setPage(1); }}
              className="relative px-3 py-2 rounded-lg text-xs font-medium transition-all"
              style={{ color: statusFilter === s.value ? '#fff' : 'var(--text-muted)' }}
            >
              {statusFilter === s.value && (
                <motion.div
                  layoutId="status-filter-bg"
                  className="absolute inset-0 rounded-lg"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
              <span className="relative z-10">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-white/10 overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.03)' }}>
          {/* Header */}
          <div className="grid grid-cols-[2fr_2fr_1.5fr_1fr_1fr_1.5fr] gap-4 px-5 py-3 border-b border-white/10 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            <span>Foydalanuvchi</span>
            <span>Kurs</span>
            <span>Summa</span>
            <span>Provider</span>
            <span>Status</span>
            <span>Sana</span>
          </div>

          {isLoading ? (
            <div>
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="grid grid-cols-[2fr_2fr_1.5fr_1fr_1fr_1.5fr] gap-4 px-5 py-4 border-b border-white/5">
                  {Array(6).fill(0).map((_, j) => <Skeleton key={j} className="h-5 rounded-lg" />)}
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 text-[var(--text-muted)] text-sm">
              To'lovlar topilmadi
            </div>
          ) : (
            items.map((p: any) => {
              const statusStyle = STATUS_STYLES[p.status] ?? STATUS_STYLES.PENDING;
              return (
                <div key={p.id}
                  className="grid grid-cols-[2fr_2fr_1.5fr_1fr_1fr_1.5fr] gap-4 px-5 py-4 border-b border-white/5 hover:bg-white/2 transition-colors items-center">
                  {/* User */}
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{p.user?.fullName ?? '—'}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{p.user?.email}</p>
                  </div>

                  {/* Course */}
                  <span className="text-sm text-[var(--text-muted)] truncate">
                    {p.course?.title ?? '—'}
                  </span>

                  {/* Amount */}
                  <div>
                    <p className="text-sm text-white font-semibold">
                      {Number(p.amount).toLocaleString('uz-UZ')} so'm
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      Ustoz: {Number(p.instructorAmount).toLocaleString('uz-UZ')}
                    </p>
                  </div>

                  {/* Provider */}
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold w-fit"
                    style={{ background: 'rgba(108,43,217,0.15)', color: '#C4B5FD' }}>
                    {p.provider}
                  </span>

                  {/* Status */}
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold w-fit"
                    style={{ background: statusStyle.bg, color: statusStyle.color }}>
                    {statusStyle.label}
                  </span>

                  {/* Date */}
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(p.createdAt).toLocaleDateString('uz-UZ')}
                    </p>
                    {p.paidAt && (
                      <p className="text-xs text-[#34D399]">
                        {new Date(p.paidAt).toLocaleDateString('uz-UZ')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-9 h-9 rounded-xl flex items-center justify-center border transition-all disabled:opacity-30"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--surface)' }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm text-[var(--text-muted)]">{page} / {totalPages}</span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-9 h-9 rounded-xl flex items-center justify-center border transition-all disabled:opacity-30"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--surface)' }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
