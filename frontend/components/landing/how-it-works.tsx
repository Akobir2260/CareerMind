'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const STEPS = [
  {
    num: '01',
    icon: '📝',
    title: "Ro'yxatdan o'ting",
    desc: "1 daqiqada hisob oching. Google orqali ham kirish mumkin. Birinchi dars bepul.",
    color: '#6C2BD9',
  },
  {
    num: '02',
    icon: '📺',
    title: "Kurs tanlang",
    desc: "Turk tili, ingliz tili va boshqa kurslar. Har kurs darajasi va narxi ko'rsatilgan.",
    color: '#2563EB',
  },
  {
    num: '03',
    icon: '🤖',
    title: "AI bilan o'rganing",
    desc: "Video ko'ring, AI ga savol bering. Streak saqlang, har kuni o'qing.",
    color: '#8B5CF6',
  },
  {
    num: '04',
    icon: '🏆',
    title: "Sertifikat oling",
    desc: "Kursni tugating — avtomatik PDF sertifikat. LinkedIn'ga qo'shing, do'stlaringizga ulashing.",
    color: '#10B981',
  },
];

export default function HowItWorks() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section ref={ref} className="py-24 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #0F0F1A 0%, #0d0d20 100%)' }}>

      {/* Background accent */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(108,43,217,0.1),transparent)]" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-1.5 text-sm text-purple-300 mb-6">
            🗺️ Qanday ishlaydi?
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
            4 ta qadam,{' '}
            <span className="gradient-text-anim">cheksiz bilim</span>
          </h2>
          <p className="text-gray-400 max-w-lg mx-auto">
            Ro'yxatdan o'tishdan sertifikat olishgacha — hammasi bir joyda.
          </p>
        </motion.div>

        {/* Steps */}
        <div className="relative">
          {/* Connecting line (desktop) */}
          <div className="hidden lg:block absolute top-16 left-0 right-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(108,43,217,0.4), rgba(37,99,235,0.4), rgba(16,185,129,0.4), transparent)' }} />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 50 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="relative group text-center"
              >
                {/* Step circle with icon */}
                <div className="relative flex justify-center mb-6">
                  <motion.div
                    whileHover={{ scale: 1.1, rotate: [0, -5, 5, 0] }}
                    transition={{ duration: 0.3 }}
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl relative z-10"
                    style={{
                      background: `linear-gradient(135deg, ${step.color}30, ${step.color}10)`,
                      border: `2px solid ${step.color}40`,
                      boxShadow: `0 0 30px ${step.color}20`,
                    }}
                  >
                    {step.icon}
                  </motion.div>

                  {/* Step number */}
                  <div
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                    style={{ background: step.color }}
                  >
                    {i + 1}
                  </div>
                </div>

                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{step.desc}</p>

                {/* Arrow (mobile) */}
                {i < STEPS.length - 1 && (
                  <div className="lg:hidden flex justify-center mt-6 mb-2 text-gray-600 text-2xl">↓</div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="text-center mt-16"
        >
          <a href="/auth/register">
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: '0 0 50px rgba(108,43,217,0.5)' }}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#6C2BD9] to-[#2563EB] text-white font-semibold text-lg shadow-[0_0_30px_rgba(108,43,217,0.3)]"
            >
              Hoziroq boshlash →
            </motion.button>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
