'use client';

import Link from 'next/link';
import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

export default function CtaSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <section ref={ref} className="py-24"
      style={{ background: 'linear-gradient(180deg, #0a0a15 0%, #0F0F1A 100%)' }}>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.97 }}
          animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-3xl overflow-hidden p-12 text-center"
          style={{
            background: 'linear-gradient(135deg, #6C2BD9 0%, #2563EB 100%)',
            boxShadow: '0 40px 100px rgba(108,43,217,0.4)',
          }}
        >
          {/* Background orbs */}
          <div className="absolute top-0 left-1/4 w-72 h-72 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-72 h-72 rounded-full bg-blue-400/10 blur-3xl" />

          {/* Animated ring */}
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.2, 0.4, 0.2] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute inset-0 rounded-3xl border-2 border-white/20"
          />

          <div className="relative z-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={inView ? { scale: 1 } : {}}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="text-6xl mb-6"
            >
              🚀
            </motion.div>

            <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
              Bugun boshlang
            </h2>
            <p className="text-purple-200 text-lg mb-10 max-w-xl mx-auto">
              O'n minglab talabalar bilan birga til o'rganing.
              Birinchi dars <strong className="text-white">bepul!</strong>
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register">
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: '0 0 40px rgba(255,255,255,0.3)' }}
                  whileTap={{ scale: 0.97 }}
                  className="px-10 py-4 rounded-2xl bg-white text-[#6C2BD9] font-bold text-lg shadow-xl"
                >
                  Bepul ro'yxatdan o'tish →
                </motion.button>
              </Link>
              <Link href="/courses">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="px-10 py-4 rounded-2xl border-2 border-white/40 text-white font-semibold text-lg hover:bg-white/10 transition-colors"
                >
                  Kurslarni ko'rish
                </motion.button>
              </Link>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap justify-center gap-6 mt-10 text-sm text-purple-200">
              <span>✓ Karta kerak emas</span>
              <span>✓ 1 daqiqada ro'yxat</span>
              <span>✓ Birinchi dars bepul</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
