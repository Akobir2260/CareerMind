'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Users, BookOpen, CreditCard, TrendingUp, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../lib/store';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';
import { Skeleton } from '../../components/ui/skeleton';

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const fadeUp  = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.28 } } };

export default function AdminDashboardPage() {
  const { user } = useAuthStore();
  const router   = useRouter();

  useEffect(() => {
    if (user === null) { router.replace('/auth/login'); return; }
    if (user && user.role !== 'ADMIN') router.replace('/dashboard');
  }, [user, router]);

  const { data: usersData, isLoading: uLoading } = useQuery({
    queryKey: ['admin-stats-users'],
    queryFn: () => api.get('/users/admin/list?limit=1').then(r => r.data),
    enabled: user?.role === 'ADMIN',
  });

  const { data: coursesData, isLoading: cLoading } = useQuery({
    queryKey: ['admin-stats-courses'],
    queryFn: () => api.get('/courses?limit=1').then(r => r.data),
    enabled: user?.role === 'ADMIN',
  });

  const { data: paymentsData, isLoading: pLoading } = useQuery({
    queryKey: ['admin-stats-payments'],
    queryFn: () => api.get('/payments/admin/all?limit=1').then(r => r.data),
    enabled: user?.role === 'ADMIN',
  });

  if (!user || user.role !== 'ADMIN') return null;

  const stats = [
    {
      label: 'Foydalanuvchilar',
      value: usersData?.total ?? 0,
      loading: uLoading,
      icon: Users,
      color: '#6C2BD9',
      href: '/admin/users',
    },
    {
      label: 'Kurslar',
      value: coursesData?.total ?? 0,
      loading: cLoading,
      icon: BookOpen,
      color: '#2563EB',
      href: '/admin/courses',
    },
    {
      label: "To'lovlar",
      value: paymentsData?.total ?? 0,
      loading: pLoading,
      icon: CreditCard,
      color: '#10B981',
      href: '/admin/payments',
    },
  ];

  const navLinks = [
    { label: 'Foydalanuvchilar', href: '/admin/users',    icon: Users,    color: '#6C2BD9', desc: "Foydalanuvchilarni boshqarish, rol o'zgartirish, bloklash" },
    { label: 'Kurslar',          href: '/admin/courses',  icon: BookOpen, color: '#2563EB', desc: 'Kurslar holati va moderatsiya' },
    { label: "To'lovlar",        href: '/admin/payments', icon: CreditCard,color: '#10B981', desc: "To'lovlar tarixi va hisobotlar" },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white">Admin panel</h1>
          </div>
          <p className="text-sm text-[var(--text-muted)] ml-13" style={{ marginLeft: '52px' }}>
            Platformani boshqarish markazi
          </p>
        </motion.div>

        {/* Stats cards */}
        <motion.div
          variants={stagger} initial="hidden" animate="show"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10"
        >
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.label} variants={fadeUp}>
                <Link href={s.href}>
                  <div
                    className="rounded-2xl border border-white/10 p-5 hover:border-white/20 transition-all cursor-pointer group"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      backdropFilter: 'blur(12px)',
                    }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ background: `${s.color}20`, color: s.color }}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-white transition-colors" />
                    </div>
                    {s.loading ? (
                      <Skeleton className="h-8 w-20 rounded-xl" />
                    ) : (
                      <p className="text-2xl font-bold text-white">{s.value.toLocaleString()}</p>
                    )}
                    <p className="text-xs text-[var(--text-muted)] mt-1">{s.label}</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Navigation cards */}
        <motion.div
          variants={stagger} initial="hidden" animate="show"
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          {navLinks.map((l) => {
            const Icon = l.icon;
            return (
              <motion.div key={l.label} variants={fadeUp}>
                <Link href={l.href}>
                  <div
                    className="rounded-2xl border border-white/10 p-6 hover:border-white/20 transition-all cursor-pointer group"
                    style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(12px)' }}
                  >
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-4"
                      style={{ background: `${l.color}20`, color: l.color }}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-white">{l.label}</h3>
                      <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-white transition-colors" />
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1">{l.desc}</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
