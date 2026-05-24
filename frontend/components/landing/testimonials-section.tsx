'use client';

import { motion } from 'framer-motion';

const TESTIMONIALS = [
  { name: 'Aziz Toshmatov', role: 'Talaba', course: 'Turk tili A1', text: 'AI yordamchi juda foydali — savollarimga darhol javob beradi. 2 oyda turk tilini bilib oldim!', avatar: 'A', color: '#6C2BD9' },
  { name: 'Nilufar Yusupova', role: 'Uy bekasi', course: 'Turk tili A1', text: 'Streak tizimi meni har kuni o\'qishga undaydi. 30 kun streak olganimda juda xursand bo\'ldim!', avatar: 'N', color: '#db2777' },
  { name: 'Bobur Rahimov', role: 'Dasturchi', course: 'Turk tili A1', text: 'Sertifikat oldim va LinkedIn profilimga qo\'shdim. Intervyuda ham yordam berdi.', avatar: 'B', color: '#2563EB' },
  { name: 'Shahnoza Karimova', role: 'O\'qituvchi', course: 'Turk tili A1', text: 'Video sifati va AI yordamchi juda zo\'r. Pulimga to\'liq arzidi!', avatar: 'S', color: '#059669' },
  { name: 'Jasur Mirzayev', role: 'Talaba', course: 'Turk tili A1', text: 'Kurs interfeysi juda qulay. Telefonda ham, kompyuterda ham a\'lo ishlaydi.', avatar: 'J', color: '#d97706' },
  { name: 'Malika Xasanova', role: 'Tarjimon', course: 'Turk tili A1', text: 'XP va badge yig\'ish o\'yindek qiziq! O\'rganish bu qadar yoqimli bo\'lishini bilmasdim.', avatar: 'M', color: '#7c3aed' },
];

const ROW_2 = [...TESTIMONIALS].reverse();

function TestimonialCard({ t }: { t: typeof TESTIMONIALS[0] }) {
  return (
    <motion.div
      whileHover={{ scale: 1.03, y: -4 }}
      transition={{ duration: 0.2 }}
      className="flex-shrink-0 w-72 rounded-2xl border border-white/8 p-5 mx-3"
      style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(8px)' }}
    >
      {/* Stars */}
      <div className="flex gap-0.5 mb-3">
        {[...Array(5)].map(i => <span key={i} className="text-yellow-400 text-xs">★</span>)}
      </div>
      <p className="text-sm text-gray-300 leading-relaxed mb-4">"{t.text}"</p>
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0"
          style={{ background: t.color }}
        >
          {t.avatar}
        </div>
        <div>
          <div className="text-sm font-semibold text-white">{t.name}</div>
          <div className="text-xs text-gray-500">{t.role} · {t.course}</div>
        </div>
      </div>
    </motion.div>
  );
}

function Marquee({ items, reverse = false }: { items: typeof TESTIMONIALS; reverse?: boolean }) {
  return (
    <div className="overflow-hidden py-3">
      <div className={`flex ${reverse ? 'marquee-reverse' : 'marquee'}`}>
        {/* Duplicate for seamless loop */}
        {[...items, ...items].map((t, i) => (
          <TestimonialCard key={i} t={t} />
        ))}
      </div>
    </div>
  );
}

export default function TestimonialsSection() {
  return (
    <section className="py-24 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #0d0d20 0%, #0F0F1A 100%)' }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-4 py-1.5 text-sm text-yellow-300 mb-6">
          💬 Talabalar fikri
        </div>
        <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4">
          Ular bilan{' '}
          <span className="gradient-text-anim">maqtanishadi</span>
        </h2>
        <p className="text-gray-400 max-w-lg mx-auto">
          10,000+ talabadan ba'zilari nima deydi
        </p>
      </div>

      {/* Marquee rows with fade edges */}
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(90deg, #0F0F1A, transparent)' }} />
        <div className="absolute right-0 top-0 bottom-0 w-24 z-10 pointer-events-none"
          style={{ background: 'linear-gradient(-90deg, #0F0F1A, transparent)' }} />

        <Marquee items={TESTIMONIALS} />
        <Marquee items={ROW_2} reverse />
      </div>
    </section>
  );
}
