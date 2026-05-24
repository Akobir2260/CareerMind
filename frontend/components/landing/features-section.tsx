'use client';

import { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useInView } from 'framer-motion';

const FEATURES = [
  {
    icon: '🤖',
    title: 'Kurs AI yordamchisi',
    desc: "Har kurs o'z AI assistenti bilan. Savol bering, grammatikangizni tekshiring, tushuntirish so'rang — real vaqtda.",
    color: '#6C2BD9',
    glow: 'rgba(108,43,217,0.3)',
    items: ['Grammatika tekshiruvi', 'Real vaqt javob', 'Kurs bo\'yicha mutaxassis'],
  },
  {
    icon: '🔥',
    title: 'Streak va XP tizimi',
    desc: "Har kuni o'qing, streak saqlang. XP va badge yig'ing — o'qish o'yinga aylanadi.",
    color: '#F59E0B',
    glow: 'rgba(245,158,11,0.3)',
    items: ['Kunlik streak', 'XP reyting', '8 xil badge'],
  },
  {
    icon: '🏆',
    title: 'PDF Sertifikat',
    desc: "Kursni 100% yakunlagach, professional PDF sertifikat oling. Ulashing, yuklab oling.",
    color: '#10B981',
    glow: 'rgba(16,185,129,0.3)',
    items: ['Avtomatik generatsiya', 'Umumiy havola', 'QR kod tekshiruvi'],
  },
];

function TiltCard({ children, glow }: { children: React.ReactNode; glow: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springX = useSpring(x, { stiffness: 80, damping: 20 });
  const springY = useSpring(y, { stiffness: 80, damping: 20 });
  const rotateX = useTransform(springY, [-60, 60], [10, -10]);
  const rotateY = useTransform(springX, [-60, 60], [-10, 10]);
  const glareX  = useTransform(springX, [-60, 60], ['0%', '100%']);
  const glareY  = useTransform(springY, [-60, 60], ['0%', '100%']);

  function onMove(e: React.MouseEvent) {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set(e.clientX - rect.left - rect.width / 2);
    y.set(e.clientY - rect.top - rect.height / 2);
  }
  function onLeave() { x.set(0); y.set(0); }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d', perspective: '800px' }}
      whileHover={{ scale: 1.03, z: 20 }}
      className="relative cursor-default h-full"
    >
      {/* Glow on hover */}
      <div
        className="absolute inset-0 rounded-3xl opacity-0 hover:opacity-100 transition-opacity duration-500 -z-10 blur-2xl scale-90"
        style={{ background: glow }}
      />
      {/* Glare */}
      <motion.div
        style={{
          background: `radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.06) 0%, transparent 60%)`,
        }}
        className="absolute inset-0 rounded-3xl pointer-events-none z-10"
      />
      {children}
    </motion.div>
  );
}

export default function FeaturesSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  return (
    <section ref={ref} className="py-24"
      style={{ background: 'linear-gradient(180deg, #0a0a15 0%, #0F0F1A 100%)' }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-4 py-1.5 text-sm text-blue-300 mb-6">
            ✨ Nima uchun CareerMind?
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
            An'anaviy kurslardan{' '}
            <span className="gradient-text-anim">farqimiz</span>
          </h2>
          <p className="text-gray-400 max-w-xl mx-auto text-lg">
            Faqat video emas — AI yordamchi, gamifikatsiya va sertifikat birgalikda.
          </p>
        </motion.div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 60 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
              <TiltCard glow={f.glow}>
                <div
                  className="h-full rounded-3xl border border-white/8 p-8 flex flex-col gap-5"
                  style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(10px)' }}
                >
                  {/* Icon */}
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
                    style={{ background: `${f.color}20`, border: `1px solid ${f.color}30` }}
                  >
                    {f.icon}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white mb-3">{f.title}</h3>
                    <p className="text-gray-400 leading-relaxed text-sm">{f.desc}</p>
                  </div>

                  {/* Feature list */}
                  <ul className="mt-auto space-y-2">
                    {f.items.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-sm text-gray-400">
                        <span className="w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                          style={{ background: `${f.color}30`, color: f.color }}>
                          ✓
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>

                  {/* Bottom accent */}
                  <div className="h-px w-full mt-2" style={{ background: `linear-gradient(90deg, ${f.color}40, transparent)` }} />
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
