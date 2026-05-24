'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Download, Share2, GraduationCap, Trophy, ArrowRight, Star, BookOpen, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useAuthStore } from '../../lib/store';
import { formatDate } from '../../lib/utils';
import api from '../../lib/api';
import Navbar from '../../components/layout/navbar';
import { Skeleton } from '../../components/ui/skeleton';

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

export default function CertificatesPage() {
  const { user } = useAuthStore();
  const router   = useRouter();

  useEffect(() => { if (!user) router.push('/auth/login'); }, [user, router]);

  const { data: certificates, isLoading } = useQuery({
    queryKey: ['certificates'],
    queryFn:  () => api.get('/certificates/my').then((r) => r.data),
    enabled:  !!user,
  });

  const handleShare = (shareToken: string) => {
    const url = `${window.location.origin}/certificates/verify/${shareToken}`;
    navigator.clipboard.writeText(url);
    toast.success('Havola nusxalandi!');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8"
        >
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #F59E0B)' }}>
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">Sertifikatlarim</h1>
            </div>
            {!isLoading && certificates?.length > 0 && (
              <p className="text-[var(--text-muted)] text-sm ml-13">
                <span className="font-semibold text-[var(--text-primary)]">{certificates.length}</span> ta sertifikat
              </p>
            )}
          </div>
          <Link href="/my-courses">
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[#6C2BD9]/40 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Kurslarimga o'tish
            </motion.button>
          </Link>
        </motion.div>

        {/* ── Content ─────────────────────────────────────────────────────── */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-80 rounded-3xl" />)}
          </div>
        ) : !certificates?.length ? (
          /* ── Bo'sh holat ── */
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-24 text-center"
          >
            <motion.div
              animate={{ rotate: [-8, 8, -4, 4, 0] }}
              transition={{ duration: 1.5, delay: 0.3 }}
              className="w-24 h-24 rounded-3xl flex items-center justify-center mb-6 text-4xl"
              style={{ background: 'linear-gradient(135deg, rgba(108,43,217,0.15), rgba(245,158,11,0.15))',
                       border: '1px dashed rgba(108,43,217,0.3)' }}
            >
              🏆
            </motion.div>
            <h2 className="text-xl font-bold text-[var(--text-primary)] mb-2">Hali sertifikat yo'q</h2>
            <p className="text-sm text-[var(--text-muted)] mb-8 max-w-xs leading-relaxed">
              Kursni 100% yakunlang va sertifikat avtomatik ravishda beriladi
            </p>
            <Link href="/my-courses">
              <motion.button
                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
              >
                Kurslarimga o'tish <ArrowRight className="w-4 h-4" />
              </motion.button>
            </Link>
          </motion.div>
        ) : (
          <motion.div
            variants={stagger} initial="hidden" animate="show"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {certificates.map((cert: any, idx: number) => (
              <motion.div key={cert.id} variants={fadeUp}>
                <CertificateCard
                  cert={cert}
                  userName={user?.fullName ?? ''}
                  idx={idx}
                  onShare={handleShare}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </main>
    </div>
  );
}

function CertificateCard({
  cert, userName, idx, onShare,
}: {
  cert: any; userName: string; idx: number; onShare: (token: string) => void;
}) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="group rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden hover:border-yellow-500/30 hover:shadow-xl transition-all duration-300"
      style={{ '--tw-shadow-color': 'rgba(245,158,11,0.12)' } as any}
    >
      {/* ── Sertifikat preview ── */}
      <div className="relative h-52 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1a0a2e 50%, #0a1535 100%)' }}>

        {/* Orbs */}
        <div className="absolute -top-6 -left-6 w-32 h-32 rounded-full opacity-20 blur-2xl"
          style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
        <div className="absolute -bottom-4 -right-4 w-28 h-28 rounded-full opacity-15 blur-2xl"
          style={{ background: 'radial-gradient(circle, #F59E0B, transparent)' }} />

        {/* Dekorativ chegara */}
        <div className="absolute inset-3 rounded-2xl border border-white/8 pointer-events-none" />
        <div className="absolute inset-[14px] rounded-xl border border-[#6C2BD9]/20 pointer-events-none" />

        {/* Stars */}
        {[...Array(3)].map((_, i) => (
          <Star key={i}
            className="absolute text-yellow-400/30 fill-yellow-400/20"
            style={{
              width: 10 + i * 4, height: 10 + i * 4,
              top:  `${20 + i * 25}%`,
              right: `${8 + i * 12}%`,
            }}
          />
        ))}

        {/* Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 14, delay: idx * 0.1 + 0.2 }}
            className="text-4xl mb-3"
          >
            🏆
          </motion.div>
          <p className="text-[10px] text-purple-300/70 uppercase tracking-[0.2em] mb-1.5">
            Sertifikat
          </p>
          <h3 className="text-white font-bold text-sm line-clamp-2 leading-tight mb-1.5">
            {cert.course?.title}
          </h3>
          <p className="text-purple-200/60 text-xs">{userName}</p>
        </div>

        {/* Verified badge */}
        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold text-white"
          style={{ background: 'rgba(16,185,129,0.85)', backdropFilter: 'blur(8px)' }}>
          <CheckCircle className="w-3 h-3" /> Haqiqiy
        </div>
      </div>

      {/* ── Info + actions ── */}
      <div className="p-5">
        {/* Date + course */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Berilgan sana</p>
            <p className="text-sm font-semibold text-[var(--text-primary)] mt-0.5">
              {formatDate(cert.issuedAt)}
            </p>
          </div>
          <div className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, rgba(108,43,217,0.15), rgba(245,158,11,0.15))' }}>
            <Trophy className="w-4 h-4 text-yellow-400" />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <a
            href={cert.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #F59E0B)' }}
            >
              <Download className="w-3.5 h-3.5" />
              Yuklab olish
            </motion.button>
          </a>

          <motion.button
            whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.93 }}
            onClick={() => onShare(cert.shareToken)}
            className="w-10 h-10 rounded-2xl flex items-center justify-center border border-[var(--border)] text-[var(--text-muted)] hover:text-[#6C2BD9] hover:border-[#6C2BD9]/40 transition-colors"
            title="Havolani nusxalash"
          >
            <Share2 className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Verify link */}
        <Link
          href={`/certificates/verify/${cert.shareToken}`}
          className="flex items-center justify-center gap-1 mt-3 text-xs text-[var(--text-muted)] hover:text-[#6C2BD9] transition-colors"
        >
          Sertifikatni tekshirish →
        </Link>
      </div>
    </motion.div>
  );
}
