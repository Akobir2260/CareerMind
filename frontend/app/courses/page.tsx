'use client';

import { useState, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Search, SlidersHorizontal, BookOpen, ChevronLeft, ChevronRight,
  Sparkles, GraduationCap, X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';
import CourseCard from '../../components/course/course-card';
import { Skeleton } from '../../components/ui/skeleton';

const LEVELS = [
  { value: '',             label: 'Barchasi',       emoji: '🌟' },
  { value: 'BEGINNER',    label: "Boshlang'ich",    emoji: '🟢' },
  { value: 'INTERMEDIATE',label: "O'rta",           emoji: '🟡' },
  { value: 'ADVANCED',    label: 'Murakkab',        emoji: '🔴' },
];

const SORTS = [
  { value: 'popular',    label: '🔥 Mashhur'   },
  { value: 'newest',     label: '✨ Yangi'      },
  { value: 'price_asc',  label: '⬇️ Arzon'     },
  { value: 'price_desc', label: '⬆️ Qimmat'    },
];

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const fadeUp  = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.28 } } };

const LIMIT = 12;

export default function CoursesPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [level, setLevel]         = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [sort, setSort]           = useState('popular');
  const [page, setPage]           = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { data: categories = [] } = useQuery<any[]>({
    queryKey: ['categories'],
    queryFn: () => api.get('/courses/categories').then(r => r.data),
    staleTime: 60000,
  });

  const handleSearchChange = (val: string) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 350);
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['courses', debouncedSearch, level, categoryId, sort, page],
    queryFn: () =>
      api.get('/courses', {
        params: {
          search:     debouncedSearch || undefined,
          level:      level      || undefined,
          categoryId: categoryId || undefined,
          sort, page, limit: LIMIT, status: 'PUBLISHED',
        },
      }).then(r => r.data),
    staleTime: 30000,
    placeholderData: (prev) => prev,
  });

  const courses    = data?.data ?? [];
  const total      = data?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const clearSearch = () => { setSearch(''); setDebouncedSearch(''); setCategoryId(''); setPage(1); };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      {/* ── Hero / Search banner ─────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-[var(--border)]"
        style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1a0a2e 60%, #0a1535 100%)' }}>

        {/* Background orbs */}
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full opacity-15 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute -bottom-20 right-0 w-64 h-64 rounded-full opacity-10 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #2563EB, transparent)' }} />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="flex items-center justify-center gap-2 mb-3">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #F59E0B)' }}>
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
              Kurslar katalogi
            </h1>
            <p className="text-purple-300/60 text-sm">
              AI yordamchisi bilan o'rganish yanada oson
            </p>
          </motion.div>

          {/* Search bar */}
          <motion.div
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative max-w-2xl mx-auto"
          >
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-300/50" />
            <input
              type="text"
              placeholder="Kurs nomi yoki mavzu bo'yicha qidirish..."
              value={search}
              onChange={e => handleSearchChange(e.target.value)}
              className="w-full pl-12 pr-12 py-4 rounded-2xl text-white text-sm transition-all outline-none placeholder:text-purple-300/40"
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.12)',
                backdropFilter: 'blur(12px)',
              }}
              onFocus={e => (e.target.style.borderColor = 'rgba(108,43,217,0.8)')}
              onBlur={e => (e.target.style.borderColor = 'rgba(255,255,255,0.12)')}
            />
            <AnimatePresence>
              {search && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  onClick={clearSearch}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-purple-300/50 hover:text-white transition-colors"
                  style={{ background: 'rgba(255,255,255,0.1)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Stats chips */}
          {!isLoading && total > 0 && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
              className="flex justify-center gap-4 mt-5 text-xs text-purple-300/50"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                {total} ta kurs mavjud
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                AI yordamchi bilan
              </span>
            </motion.div>
          )}
        </div>
      </div>

      {/* ── Filter + Grid ─────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

        {/* Filter bar */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-8"
        >
          {/* Level pills */}
          <div className="flex items-center gap-1 p-1 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--text-muted)] ml-2 flex-shrink-0" />
            {LEVELS.map(l => (
              <button
                key={l.value}
                onClick={() => { setLevel(l.value); setPage(1); }}
                className="relative flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-200"
                style={{
                  color: level === l.value ? '#fff' : 'var(--text-muted)',
                }}
              >
                {level === l.value && (
                  <motion.div
                    layoutId="level-bg"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{l.emoji}</span>
                <span className="relative z-10 hidden sm:inline">{l.label}</span>
              </button>
            ))}
          </div>

          {/* Category filter */}
          {categories.length > 0 && (
            <div className="relative">
              <select
                value={categoryId}
                onChange={e => { setCategoryId(e.target.value); setPage(1); }}
                className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-all outline-none"
                style={{
                  background: 'var(--surface)',
                  borderColor: categoryId ? 'rgba(108,43,217,0.6)' : 'var(--border)',
                  color: categoryId ? '#c4b5fd' : 'var(--text-secondary)',
                }}
              >
                <option value="">Barcha kategoriyalar</option>
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronRight className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 rotate-90 text-[var(--text-muted)] pointer-events-none" />
            </div>
          )}

          {/* Sort */}
          <div className="relative">
            <select
              value={sort}
              onChange={e => { setSort(e.target.value); setPage(1); }}
              className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border text-xs font-medium cursor-pointer transition-all outline-none"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              {SORTS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <ChevronRight className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 rotate-90 text-[var(--text-muted)] pointer-events-none" />
          </div>

          {/* Count */}
          {total > 0 && (
            <span className="ml-auto text-xs text-[var(--text-muted)]">
              <span className="font-semibold text-[var(--text-secondary)]">{total}</span> ta kurs
            </span>
          )}
        </motion.div>

        {/* Grid */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array(LIMIT).fill(0).map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-3xl" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-28 text-center"
            >
              <motion.div
                animate={{ rotate: [-8, 8, -4, 4, 0] }}
                transition={{ duration: 1.4, delay: 0.3 }}
                className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6"
                style={{
                  background: 'linear-gradient(135deg, rgba(108,43,217,0.12), rgba(37,99,235,0.12))',
                  border: '1px dashed rgba(108,43,217,0.3)',
                }}
              >
                <BookOpen className="w-10 h-10" style={{ color: '#6C2BD9' }} />
              </motion.div>
              <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">
                Hech narsa topilmadi
              </h2>
              <p className="text-sm text-[var(--text-muted)] mb-6 max-w-xs">
                Qidiruvni o'zgartirib ko'ring yoki filtrlarni olib tashlang
              </p>
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={() => { clearSearch(); setLevel(''); setCategoryId(''); }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold text-white"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                <X className="w-4 h-4" /> Filtrlarni tozalash
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key={`${debouncedSearch}-${level}-${sort}-${page}`}
              variants={stagger}
              initial="hidden"
              animate="show"
              className={[
                'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5',
                isFetching ? 'opacity-70' : 'opacity-100',
              ].join(' ')}
              style={{ transition: 'opacity 0.2s' }}
            >
              {courses.map((c: any) => (
                <motion.div key={c.id} variants={fadeUp}>
                  <CourseCard course={c} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Pagination ─────────────────────────────────────────────────── */}
        {totalPages > 1 && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="flex items-center justify-center gap-2 mt-12"
          >
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-9 h-9 rounded-xl flex items-center justify-center border transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--surface)' }}
            >
              <ChevronLeft className="w-4 h-4" />
            </motion.button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .reduce<(number | '...')[]>((acc, p, idx, arr) => {
                if (idx > 0 && (p as number) - (arr[idx - 1] as number) > 1) acc.push('...');
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === '...' ? (
                  <span key={`dots-${i}`} className="w-9 text-center text-[var(--text-muted)] text-sm">…</span>
                ) : (
                  <motion.button
                    key={p}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setPage(p as number)}
                    className="w-9 h-9 rounded-xl text-sm font-semibold transition-all"
                    style={
                      page === p
                        ? { background: 'linear-gradient(135deg, #6C2BD9, #2563EB)', color: '#fff', border: 'none' }
                        : { background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--text-muted)', border: '1px solid' }
                    }
                  >
                    {p}
                  </motion.button>
                )
              )}

            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-9 h-9 rounded-xl flex items-center justify-center border transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)', background: 'var(--surface)' }}
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
