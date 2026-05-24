'use client';

import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap, CheckCircle2, XCircle, ExternalLink, Star, Trophy, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDate } from '../../../../lib/utils';
import api from '../../../../lib/api';
import Link from 'next/link';

export default function CertificateVerifyPage() {
  const { token } = useParams<{ token: string }>();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['cert-verify', token],
    queryFn: () => api.get(`/certificates/verify/${token}`).then((r) => r.data),
    retry: false,
  });

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1a0a2e 50%, #0a1535 100%)' }}>

      {/* Background orbs */}
      <div className="fixed -top-32 -left-32 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
      <div className="fixed -bottom-32 -right-32 w-96 h-96 rounded-full opacity-10 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #F59E0B, transparent)' }} />

      <div className="w-full max-w-lg relative z-10">

        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <Link href="/" className="inline-flex items-center gap-2 text-white font-bold text-xl">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6C2BD9, #F59E0B)' }}>
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            CareerMind
          </Link>
          <p className="text-xs text-purple-300/50 mt-1 uppercase tracking-[0.2em]">Sertifikat tekshirish</p>
        </motion.div>

        {isLoading ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border border-white/10 bg-white/5 p-10 text-center"
            style={{ backdropFilter: 'blur(12px)' }}
          >
            <div className="w-14 h-14 rounded-full border-2 border-purple-400/30 border-t-purple-400 animate-spin mx-auto mb-5" />
            <p className="text-gray-400 text-sm">Sertifikat tekshirilmoqda...</p>
          </motion.div>

        ) : isError || !data?.valid ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border border-red-500/20 overflow-hidden"
            style={{ background: 'rgba(239,68,68,0.05)', backdropFilter: 'blur(12px)' }}
          >
            <div className="p-10 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
              >
                <XCircle className="w-16 h-16 text-red-400 mx-auto mb-5" />
              </motion.div>
              <h2 className="text-xl font-bold text-white mb-2">Sertifikat topilmadi</h2>
              <p className="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto">
                Bu havola yaroqsiz yoki sertifikat mavjud emas.
              </p>
              <div className="mt-6 h-px bg-white/5" />
              <Link href="/courses" className="inline-flex items-center gap-2 mt-6 text-sm text-purple-400 hover:text-purple-300 transition-colors">
                <ExternalLink className="w-4 h-4" />
                Kurslarni ko'rish
              </Link>
            </div>
          </motion.div>

        ) : (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="rounded-3xl border border-purple-500/20 overflow-hidden"
            style={{ boxShadow: '0 24px 80px rgba(108,43,217,0.2)' }}
          >
            {/* Certificate preview area */}
            <div className="relative overflow-hidden py-12 px-8 text-center"
              style={{ background: 'linear-gradient(135deg, #0F0F1A 0%, #1a0a2e 55%, #0a1535 100%)' }}>

              {/* Orbs */}
              <div className="absolute -top-8 -left-8 w-40 h-40 rounded-full opacity-20 blur-2xl"
                style={{ background: 'radial-gradient(circle, #6C2BD9, transparent)' }} />
              <div className="absolute -bottom-8 -right-8 w-36 h-36 rounded-full opacity-15 blur-2xl"
                style={{ background: 'radial-gradient(circle, #F59E0B, transparent)' }} />

              {/* Double decorative border */}
              <div className="absolute inset-4 rounded-2xl border border-white/8 pointer-events-none" />
              <div className="absolute inset-[18px] rounded-xl border border-[#6C2BD9]/20 pointer-events-none" />

              {/* Corner stars */}
              {[...Array(4)].map((_, i) => (
                <Star key={i}
                  className="absolute text-yellow-400/20 fill-yellow-400/15"
                  style={{
                    width: 10 + (i % 2) * 5,
                    height: 10 + (i % 2) * 5,
                    top:    i < 2 ? '16px' : undefined,
                    bottom: i >= 2 ? '16px' : undefined,
                    left:   i % 2 === 0 ? '20px' : undefined,
                    right:  i % 2 === 1 ? '20px' : undefined,
                  }}
                />
              ))}

              {/* Verified stamp (top right) */}
              <div className="absolute top-4 right-4 flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold text-white"
                style={{ background: 'rgba(16,185,129,0.85)', backdropFilter: 'blur(8px)' }}>
                <CheckCircle2 className="w-3 h-3" /> Tasdiqlandi
              </div>

              {/* Content */}
              <div className="relative z-10">
                <p className="text-[10px] text-purple-300/60 uppercase tracking-[0.25em] mb-5">
                  Sertifikat
                </p>

                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.2 }}
                  className="text-5xl mb-5"
                >
                  🏆
                </motion.div>

                <p className="text-xs text-gray-400 mb-2">Ushbu sertifikat</p>

                <motion.h2
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-2xl font-bold text-white mb-2"
                >
                  {data.studentName}
                </motion.h2>

                <p className="text-xs text-gray-500 mb-4">tomonidan muvaffaqiyatli yakunlandi</p>

                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="inline-block px-5 py-2 rounded-xl text-sm font-semibold"
                  style={{ background: 'rgba(108,43,217,0.25)', border: '1px solid rgba(108,43,217,0.4)', color: '#c4b5fd' }}
                >
                  {data.courseTitle}
                </motion.div>
              </div>
            </div>

            {/* Details panel */}
            <div className="p-6 space-y-4" style={{ background: 'rgba(26,26,46,0.8)', backdropFilter: 'blur(12px)' }}>

              {/* Info rows */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm py-2.5 px-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <span className="text-gray-400">Berilgan sana</span>
                  <span className="text-white font-semibold">{formatDate(data.issuedAt)}</span>
                </div>

                <div className="flex items-center justify-between text-sm py-2.5 px-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <span className="text-gray-400">Holat</span>
                  <span className="flex items-center gap-1.5 font-semibold text-[#10B981]">
                    <CheckCircle2 className="w-4 h-4" /> Haqiqiy sertifikat
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm py-2.5 px-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.04)' }}>
                  <span className="text-gray-400">Platforma</span>
                  <span className="flex items-center gap-1.5 text-purple-300 font-semibold">
                    <Shield className="w-4 h-4" /> CareerMind
                  </span>
                </div>
              </div>

              {/* Divider */}
              <div className="h-px bg-white/5" />

              {/* CTA */}
              <Link href="/courses">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                >
                  <ExternalLink className="w-4 h-4" />
                  Kurslarni ko'rish
                </motion.button>
              </Link>

              <p className="text-center text-xs text-gray-600 mt-2">
                Bu sertifikat CareerMind tomonidan raqamli imzolangan
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
