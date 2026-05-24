'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

const STATS = [
  { value: 10000, suffix: '+', label: "Ta'lim oluvchilar", icon: '👥', color: '#6C2BD9' },
  { value: 50,    suffix: '+', label: 'Kurslar',           icon: '📚', color: '#2563EB' },
  { value: 4.9,   suffix: '',  label: "O'rtacha baho",     icon: '⭐', color: '#F59E0B', decimal: true },
  { value: 98,    suffix: '%', label: 'Muvaffaqiyat',      icon: '🎯', color: '#10B981' },
];

function Counter({ to, suffix, decimal, color }: { to: number; suffix: string; decimal?: boolean; color: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  useEffect(() => {
    if (!inView) return;
    const duration = 1800;
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(decimal ? Math.round(eased * to * 10) / 10 : Math.round(eased * to));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [inView, to, decimal]);

  return (
    <span ref={ref} style={{ color }}>
      {decimal ? count.toFixed(1) : count.toLocaleString()}
      {suffix}
    </span>
  );
}

export default function StatsSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  return (
    <section ref={ref} className="relative py-20 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #0F0F1A 0%, #0a0a15 100%)' }}>
      {/* Top divider */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-8"
        >
          {STATS.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="relative group text-center"
            >
              {/* Glow */}
              <div
                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl"
                style={{ background: `radial-gradient(circle, ${stat.color}20 0%, transparent 70%)` }}
              />
              <div
                className="relative rounded-2xl border border-white/6 p-8 group-hover:border-white/12 transition-colors"
                style={{ background: 'rgba(255,255,255,0.03)' }}
              >
                <div className="text-4xl mb-3">{stat.icon}</div>
                <div className="text-4xl lg:text-5xl font-bold mb-2 tabular-nums">
                  <Counter to={stat.value} suffix={stat.suffix} decimal={stat.decimal} color={stat.color} />
                </div>
                <div className="text-sm text-gray-500">{stat.label}</div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />
    </section>
  );
}
