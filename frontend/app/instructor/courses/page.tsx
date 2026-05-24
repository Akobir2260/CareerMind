'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Plus, BookOpen, Users, Eye, Edit2, TrendingUp,
  DollarSign, BarChart2, Sparkles, GraduationCap,
  Clock, Star, ChevronRight, Layers,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../../lib/store';
import { formatPrice } from '../../../lib/utils';
import api from '../../../lib/api';
import Navbar from '../../../components/layout/navbar';
import { Skeleton } from '../../../components/ui/skeleton';

const STATUS_CFG: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  DRAFT:     { label: 'Qoralama',      dot: '#F59E0B', bg: 'rgba(245,158,11,0.12)',  text: '#F59E0B' },
  PUBLISHED: { label: 'Nashr etilgan', dot: '#10B981', bg: 'rgba(16,185,129,0.12)',  text: '#10B981' },
  ARCHIVED:  { label: 'Arxivlangan',   dot: '#6B7280', bg: 'rgba(107,114,128,0.12)', text: '#6B7280' },
};

const LEVEL_LABEL: Record<string, string> = {
  BEGINNER: "Boshlang'ich",
  INTERMEDIATE: "O'rta",
  ADVANCED: 'Murakkab',
};

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const fadeUp  = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.32 } } };

export default function InstructorCoursesPage() {
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) { router.push('/auth/login'); return; }
    if (user.role !== 'INSTRUCTOR' && user.role !== 'ADMIN') router.push('/dashboard');
  }, [user, router]);

  const { data: courses = [], isLoading } = useQuery<any[]>({
    queryKey: ['instructor-courses'],
    queryFn: () => api.get('/courses/instructor/my').then(r => r.data),
    enabled: !!user && (user.role === 'INSTRUCTOR' || user.role === 'ADMIN'),
  });

  const totalStudents = courses.reduce((s, c) => s + (c.studentsCount ?? 0), 0);
  const totalLessons  = courses.reduce((s, c) => s + (c.lessonsCount ?? 0), 0);
  const publishedCount = courses.filter(c => c.status === 'PUBLISHED').length;

  return (
    <div className="min-h-screen" style={{ background: '#0F0F1A' }}>
      <Navbar />

      {/* ── Hero header ─────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full blur-3xl opacity-10"
            style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
          <div className="absolute top-0 right-0 w-72 h-72 rounded-full blur-3xl opacity-8"
            style={{ background: 'radial-gradient(circle, #2563EB, transparent)' }} />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                <GraduationCap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Ustoz paneli</h1>
                <p className="text-sm mt-0.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  Kurslaringizni boshqaring va o'sishingizni kuzating
                </p>
              </div>
            </div>

            <Link href="/instructor/courses/new">
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold text-white shadow-lg"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', boxShadow: '0 4px 20px rgba(108,43,217,0.4)' }}
              >
                <Plus className="w-4 h-4" /> Yangi kurs yaratish
              </motion.button>
            </Link>
          </motion.div>

          {/* Stats row */}
          {!isLoading && courses.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-8"
            >
              {[
                { icon: BookOpen,   label: 'Jami kurslar',    value: courses.length,  color: '#6C2BD9' },
                { icon: TrendingUp, label: 'Nashr etilgan',   value: publishedCount,  color: '#10B981' },
                { icon: Users,      label: 'Jami talabalar',  value: totalStudents,   color: '#2563EB' },
                { icon: Layers,     label: 'Jami darslar',    value: totalLessons,    color: '#F59E0B' },
              ].map((s, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}
                  className="rounded-2xl p-4 flex items-center gap-3"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${s.color}18` }}>
                    <s.icon className="w-5 h-5" style={{ color: s.color }} />
                  </div>
                  <div>
                    <p className="text-xl font-bold text-white">{s.value}</p>
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{s.label}</p>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Course list ─────────────────────────────────────────────────── */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3,4,5,6].map(i => (
              <Skeleton key={i} className="h-72 rounded-3xl" style={{ background: 'rgba(255,255,255,0.04)' }} />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-32 text-center"
          >
            <motion.div
              animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
              className="w-28 h-28 rounded-3xl flex items-center justify-center mb-6"
              style={{
                background: 'linear-gradient(135deg, rgba(108,43,217,0.12), rgba(37,99,235,0.12))',
                border: '1px dashed rgba(108,43,217,0.3)',
              }}
            >
              <BookOpen className="w-12 h-12" style={{ color: '#6C2BD9' }} />
            </motion.div>
            <h2 className="text-2xl font-bold text-white mb-3">Hali kurs yaratmagansiz</h2>
            <p className="text-sm mb-8 max-w-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Birinchi kursингizni yarating va talabalar bilan bilimingizni ulashing
            </p>
            <Link href="/instructor/courses/new">
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-semibold text-white"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', boxShadow: '0 4px 20px rgba(108,43,217,0.35)' }}
              >
                <Plus className="w-4 h-4" /> Kurs yaratish
              </motion.button>
            </Link>
          </motion.div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
                <span className="text-white font-semibold">{courses.length}</span> ta kurs
              </p>
            </div>

            <motion.div
              variants={stagger} initial="hidden" animate="show"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
            >
              <AnimatePresence>
                {courses.map((course: any) => {
                  const st = STATUS_CFG[course.status] ?? STATUS_CFG.DRAFT;
                  return (
                    <motion.div
                      key={course.id}
                      variants={fadeUp}
                      whileHover={{ y: -4 }}
                      className="group rounded-3xl overflow-hidden"
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.07)',
                        transition: 'border-color 0.2s',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(108,43,217,0.4)')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)')}
                    >
                      {/* Thumbnail */}
                      <div className="relative h-44 overflow-hidden" style={{ background: 'linear-gradient(135deg, #1A1A2E, #16213E)' }}>
                        {course.thumbnailUrl ? (
                          <img
                            src={course.thumbnailUrl} alt={course.title}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <BookOpen className="w-12 h-12 opacity-20 text-white" />
                          </div>
                        )}
                        {/* Gradient overlay */}
                        <div className="absolute inset-0"
                          style={{ background: 'linear-gradient(to top, rgba(15,15,26,0.9) 0%, transparent 60%)' }} />

                        {/* Status badge */}
                        <div className="absolute top-3 left-3">
                          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm"
                            style={{ background: st.bg, color: st.text, border: `1px solid ${st.dot}30` }}>
                            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: st.dot }} />
                            {st.label}
                          </span>
                        </div>

                        {/* AI badge */}
                        {course.aiEnabled && (
                          <div className="absolute top-3 right-3">
                            <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm"
                              style={{ background: 'rgba(108,43,217,0.3)', color: '#A78BFA', border: '1px solid rgba(108,43,217,0.4)' }}>
                              <Sparkles className="w-3 h-3" /> AI
                            </span>
                          </div>
                        )}

                        {/* Level at bottom */}
                        {course.level && (
                          <div className="absolute bottom-3 left-3">
                            <span className="px-2 py-0.5 rounded-lg text-xs font-medium"
                              style={{ background: 'rgba(0,0,0,0.5)', color: 'rgba(255,255,255,0.7)', backdropFilter: 'blur(8px)' }}>
                              {LEVEL_LABEL[course.level] ?? course.level}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Card body */}
                      <div className="p-4">
                        <h3 className="font-semibold text-white mb-3 leading-snug line-clamp-2">
                          {course.title}
                        </h3>

                        {/* Stats row */}
                        <div className="grid grid-cols-3 gap-2 mb-4">
                          {[
                            { icon: Users,  val: course.studentsCount ?? 0,  label: 'talaba' },
                            { icon: Clock,  val: course.lessonsCount ?? 0,    label: 'dars' },
                            { icon: Star,   val: Number(course.ratingAvg ?? 0).toFixed(1), label: 'reyting' },
                          ].map((stat, i) => (
                            <div key={i} className="flex flex-col items-center py-2 rounded-xl"
                              style={{ background: 'rgba(255,255,255,0.04)' }}>
                              <stat.icon className="w-3.5 h-3.5 mb-1" style={{ color: 'rgba(255,255,255,0.4)' }} />
                              <span className="text-sm font-bold text-white">{stat.val}</span>
                              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{stat.label}</span>
                            </div>
                          ))}
                        </div>

                        {/* Price */}
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-base font-bold" style={{ color: '#10B981' }}>
                            {formatPrice(course.discountPrice ?? course.price)}
                          </span>
                          {course.discountPrice && course.price && (
                            <span className="text-xs line-through" style={{ color: 'rgba(255,255,255,0.3)' }}>
                              {formatPrice(course.price)}
                            </span>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex gap-2">
                          <Link href={`/instructor/courses/${course.id}/edit`} className="flex-1">
                            <motion.button
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-sm font-semibold text-white"
                              style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Tahrirlash
                            </motion.button>
                          </Link>
                          <Link href={`/courses/${course.id}`}>
                            <motion.button
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                              className="flex items-center justify-center p-2 rounded-xl"
                              style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.6)' }}
                            >
                              <Eye className="w-4 h-4" />
                            </motion.button>
                          </Link>
                          <Link href={`/instructor/courses/${course.id}/analytics`}>
                            <motion.button
                              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                              className="flex items-center justify-center p-2 rounded-xl"
                              style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.6)' }}
                            >
                              <BarChart2 className="w-4 h-4" />
                            </motion.button>
                          </Link>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>

            {/* Bottom CTA */}
            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
              className="mt-10 rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
              style={{
                background: 'linear-gradient(135deg, rgba(108,43,217,0.12), rgba(37,99,235,0.08))',
                border: '1px solid rgba(108,43,217,0.2)',
              }}
            >
              <div>
                <p className="text-white font-semibold mb-1">Yangi kurs yaratmoqchimisiz?</p>
                <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  AI assistant bilan jihozlangan kurs yarating va talabalarni jalb qiling
                </p>
              </div>
              <Link href="/instructor/courses/new">
                <motion.button
                  whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold text-white flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                >
                  <Plus className="w-4 h-4" /> Kurs yaratish <ChevronRight className="w-4 h-4" />
                </motion.button>
              </Link>
            </motion.div>
          </>
        )}
      </main>
    </div>
  );
}
