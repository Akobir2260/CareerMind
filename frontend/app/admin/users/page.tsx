'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Search, X, ChevronLeft, ChevronRight,
  Shield, ShieldOff, UserCog, MoreHorizontal,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useAuthStore } from '../../../lib/store';
import api from '../../../lib/api';
import Navbar from '../../../components/layout/navbar';
import { Skeleton } from '../../../components/ui/skeleton';

const LIMIT = 20;
const ROLES = [
  { value: '',           label: 'Barchasi' },
  { value: 'STUDENT',    label: 'Talaba' },
  { value: 'INSTRUCTOR', label: 'Ustoz' },
  { value: 'ADMIN',      label: 'Admin' },
];
const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  STUDENT:    { bg: 'rgba(37,99,235,0.15)',   color: '#60A5FA' },
  INSTRUCTOR: { bg: 'rgba(245,158,11,0.15)',  color: '#FBBF24' },
  ADMIN:      { bg: 'rgba(239,68,68,0.15)',   color: '#F87171' },
};

export default function AdminUsersPage() {
  const { user }   = useAuthStore();
  const router     = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch]         = useState('');
  const [debouncedSearch, setDebounced] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage]             = useState(1);
  const [openMenu, setOpenMenu]     = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (user === null) { router.replace('/auth/login'); return; }
    if (user && user.role !== 'ADMIN') router.replace('/dashboard');
  }, [user, router]);

  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setDebounced(val); setPage(1); }, 350);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', debouncedSearch, roleFilter, page],
    queryFn: () =>
      api.get('/users/admin/list', {
        params: { search: debouncedSearch || undefined, role: roleFilter || undefined, page, limit: LIMIT },
      }).then(r => r.data),
    enabled: user?.role === 'ADMIN',
  });

  const blockMutation = useMutation({
    mutationFn: ({ id, blocked }: { id: string; blocked: boolean }) =>
      api.patch(`/users/admin/${id}/${blocked ? 'block' : 'unblock'}`),
    onSuccess: (_, vars) => {
      toast.success(vars.blocked ? 'Foydalanuvchi bloklandi' : 'Blok olib tashlandi');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Xato'),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      api.patch(`/users/admin/${id}/role`, { role }),
    onSuccess: (_, vars) => {
      toast.success(`Rol ${vars.role} ga o'zgartirildi`);
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      setOpenMenu(null);
    },
    onError: (err: any) => toast.error(err.response?.data?.message ?? 'Xato'),
  });

  if (!user || user.role !== 'ADMIN') return null;

  const users      = data?.users ?? [];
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
          <h1 className="text-2xl font-bold text-white">Foydalanuvchilar</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">{total.toLocaleString()} ta foydalanuvchi</p>
        </motion.div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Ism yoki email bo'yicha qidirish..."
              className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm text-white outline-none transition-all"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
              onFocus={e => { e.currentTarget.style.borderColor = 'rgba(108,43,217,0.8)'; }}
              onBlur={e => { e.currentTarget.style.borderColor = 'var(--border)'; }}
            />
            {search && (
              <button onClick={() => handleSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            {ROLES.map(r => (
              <button
                key={r.value}
                onClick={() => { setRoleFilter(r.value); setPage(1); }}
                className="relative px-3 py-2 rounded-lg text-xs font-medium transition-all"
                style={{ color: roleFilter === r.value ? '#fff' : 'var(--text-muted)' }}
              >
                {roleFilter === r.value && (
                  <motion.div
                    layoutId="role-filter-bg"
                    className="absolute inset-0 rounded-lg"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{r.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-white/10 overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.03)' }}>
          {/* Header */}
          <div className="grid grid-cols-[2fr_2fr_1fr_1fr_1.5fr_0.5fr] gap-4 px-5 py-3 border-b border-white/10 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
            <span>Ism</span>
            <span>Email</span>
            <span>Rol</span>
            <span>Status</span>
            <span>Sana</span>
            <span></span>
          </div>

          {isLoading ? (
            <div className="space-y-0">
              {Array(8).fill(0).map((_, i) => (
                <div key={i} className="grid grid-cols-[2fr_2fr_1fr_1fr_1.5fr_0.5fr] gap-4 px-5 py-4 border-b border-white/5">
                  <Skeleton className="h-5 rounded-lg" />
                  <Skeleton className="h-5 rounded-lg" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 rounded-lg" />
                  <Skeleton className="h-5 w-8 rounded-lg" />
                </div>
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16 text-[var(--text-muted)] text-sm">
              Foydalanuvchilar topilmadi
            </div>
          ) : (
            users.map((u: any) => {
              const roleStyle = ROLE_COLORS[u.role] ?? ROLE_COLORS.STUDENT;
              return (
                <div key={u.id}
                  className="grid grid-cols-[2fr_2fr_1fr_1fr_1.5fr_0.5fr] gap-4 px-5 py-4 border-b border-white/5 hover:bg-white/2 transition-colors items-center relative">
                  {/* Name */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    {u.avatarUrl ? (
                      <img src={u.avatarUrl} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', color: '#fff' }}>
                        {u.fullName?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm text-white truncate">{u.fullName}</span>
                  </div>

                  {/* Email */}
                  <span className="text-sm text-[var(--text-muted)] truncate">{u.email}</span>

                  {/* Role */}
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold w-fit"
                    style={{ background: roleStyle.bg, color: roleStyle.color }}>
                    {u.role === 'STUDENT' ? 'Talaba' : u.role === 'INSTRUCTOR' ? 'Ustoz' : 'Admin'}
                  </span>

                  {/* Status */}
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold w-fit"
                    style={u.isBlocked
                      ? { background: 'rgba(239,68,68,0.15)', color: '#F87171' }
                      : { background: 'rgba(16,185,129,0.15)', color: '#34D399' }}>
                    {u.isBlocked ? 'Bloklangan' : 'Faol'}
                  </span>

                  {/* Date */}
                  <span className="text-xs text-[var(--text-muted)]">
                    {new Date(u.createdAt).toLocaleDateString('uz-UZ')}
                  </span>

                  {/* Actions */}
                  <div className="relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === u.id ? null : u.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-white hover:bg-white/10 transition-all"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    <AnimatePresence>
                      {openMenu === u.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -4 }}
                          transition={{ duration: 0.15 }}
                          className="absolute right-0 top-9 z-50 rounded-xl border border-white/10 shadow-2xl p-1.5 min-w-[170px]"
                          style={{ background: '#1A1A2E' }}
                        >
                          {/* Rol o'zgartirish */}
                          {['STUDENT', 'INSTRUCTOR'].filter(r => r !== u.role).map(r => (
                            <button
                              key={r}
                              onClick={() => roleMutation.mutate({ id: u.id, role: r })}
                              disabled={roleMutation.isPending}
                              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-white hover:bg-white/10 transition-colors"
                            >
                              <UserCog className="w-4 h-4 text-[#A78BFA]" />
                              {r === 'INSTRUCTOR' ? 'Ustoz qilish' : 'Talaba qilish'}
                            </button>
                          ))}
                          {/* Block/Unblock */}
                          {u.role !== 'ADMIN' && (
                            <button
                              onClick={() => {
                                blockMutation.mutate({ id: u.id, blocked: !u.isBlocked });
                                setOpenMenu(null);
                              }}
                              disabled={blockMutation.isPending}
                              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm hover:bg-white/10 transition-colors"
                              style={{ color: u.isBlocked ? '#34D399' : '#F87171' }}
                            >
                              {u.isBlocked
                                ? <><ShieldOff className="w-4 h-4" /> Blokni ochish</>
                                : <><Shield className="w-4 h-4" /> Bloklash</>}
                            </button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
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
            <span className="text-sm text-[var(--text-muted)]">
              {page} / {totalPages}
            </span>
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
