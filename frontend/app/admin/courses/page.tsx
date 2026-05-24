'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Users,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';
import Navbar from '../../../components/layout/navbar';
import { Skeleton } from '../../../components/ui/skeleton';

const LIMIT = 20;

const STATUS_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  DRAFT:     { bg: 'rgba(107,114,128,0.15)', color: '#9CA3AF', label: "Qoralama" },
  PUBLISHED: { bg: 'rgba(16,185,129,0.15)',  color: '#34D399', label: 'Nashr' },
  ARCHIVED:  { bg: 'rgba(239,68,68,0.15)',   color: '#F87171', label: 'Arxiv' },
};

const STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;

export default function AdminCoursesPage() {
  const { user }    = useAuthStore();
  const router      = useRouter();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (user === null) { router.replace('/auth/login'); return; }
    if (user && user.role !== 'ADMIN') router.replace('/dashboard');
  }, [user, router]);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-courses', page],
    queryFn: () =>
      api.get('/courses', { params: { page, limit: LIMIT } }).then(r => r.data),
    enabled: user?.role === 'ADMIN',
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/courses/${id}`, { status }),
    onSuccess: () => {
      toast.success('Kurs holati yangilandi');
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Xato'),
  });

  if (!user || user.role !== 'ADMIN') return null;

  const courses    = data?.data ?? [];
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
          <h1 className="text-2xl font-bold text-white">Kurslar</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{total.toLocaleString()} ta kurs</p>
        </motion.div>

        {/* Table */}
        <div className="rounded-2xl border border-white/10 overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.03)' }}>
          {/* Header */}
          <div className="grid grid-cols-[3fr_2fr_1fr_1fr_1fr_1.5fr] gap-4 px-5 py-3 border-b border-white/10 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            <span>Kurs nomi</span>
            <span>Ustoz</span>
            <span>Narx</span>
            <span>Status</span>
            <span>Talabalar</span>
            <span>Holat o'zgartir</span>
          </div>

          {isLoading ? (
            <div>
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="grid grid-cols-[3fr_2fr_1fr_1fr_1fr_1.5fr] gap-4 px-5 py-4 border-b border-white/5">
                  <Skeleton className="h-5 rounded-lg" />
                  <Skeleton className="h-5 rounded-lg" />
                  <Skeleton className="h-5 w-20 rounded-lg" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-lg" />
                  <Skeleton className="h-7 w-32 rounded-xl" />
                </div>
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className="text-center py-16 text-[var(--text-muted)] text-sm">Kurslar topilmadi</div>
          ) : (
            courses.map((c: any) => {
              const statusStyle = STATUS_STYLES[c.status] ?? STATUS_STYLES.DRAFT;
              return (
                <div key={c.id}
                  className="grid grid-cols-[3fr_2fr_1fr_1fr_1fr_1.5fr] gap-4 px-5 py-4 border-b border-white/5 hover:bg-white/2 transition-colors items-center">
                  {/* Course name */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    {c.thumbnailUrl ? (
                      <img src={c.thumbnailUrl} alt="" className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ background: 'rgba(108,43,217,0.2)' }}>
                        <BookOpen className="w-4 h-4" style={{ color: '#A78BFA' }} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm text-white font-medium truncate">{c.title}</p>
                      {c.category?.name && (
                        <p className="text-xs text-[var(--text-muted)] truncate">{c.category.name}</p>
                      )}
                    </div>
                  </div>

                  {/* Instructor */}
                  <div className="flex items-center gap-2 min-w-0">
                    {c.instructor?.avatarUrl ? (
                      <img src={c.instructor.avatarUrl} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', color: '#fff' }}>
                        {c.instructor?.fullName?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm text-[var(--text-muted)] truncate">{c.instructor?.fullName}</span>
                  </div>

                  {/* Price */}
                  <span className="text-sm text-white">
                    {Number(c.discountPrice ?? c.price) === 0
                      ? 'Bepul'
                      : `${Number(c.discountPrice ?? c.price).toLocaleString('uz-UZ')}`}
                  </span>

                  {/* Status badge */}
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold w-fit"
                    style={{ background: statusStyle.bg, color: statusStyle.color }}>
                    {statusStyle.label}
                  </span>

                  {/* Students */}
                  <div className="flex items-center gap-1 text-sm text-[var(--text-muted)]">
                    <Users className="w-3.5 h-3.5" />
                    {c.studentsCount}
                  </div>

                  {/* Status change dropdown */}
                  <select
                    value={c.status}
                    onChange={e => statusMutation.mutate({ id: c.id, status: e.target.value })}
                    disabled={statusMutation.isPending}
                    className="appearance-none px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer outline-none transition-all disabled:opacity-50"
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      color: 'white',
                    }}
                  >
                    {STATUSES.map(s => (
                      <option key={s} value={s} style={{ background: '#1A1A2E' }}>
                        {STATUS_STYLES[s].label}
                      </option>
                    ))}
                  </select>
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
