'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

export default function HeroSection() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 40, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 40, damping: 20 });
  const rotateX = useTransform(springY, [-300, 300], [6, -6]);
  const rotateY = useTransform(springX, [-300, 300], [-6, 6]);

  function onMouseMove(e: React.MouseEvent) {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
  }
  function onMouseLeave() { mouseX.set(0); mouseY.set(0); }

  return (
    <section
      ref={containerRef}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className="relative min-h-screen flex items-center overflow-hidden hero-bg"
    >
      {/* Ambient orbs */}
      <div className="hero-orb hero-orb-1" />
      <div className="hero-orb hero-orb-2" />
      <div className="hero-orb hero-orb-3" />

      {/* Grid overlay */}
      <div className="hero-grid" />

      {/* Floating particles */}
      {[...Array(20)].map((_, i) => (
        <div
          key={i}
          className="particle"
          style={{
            left: `${5 + (i * 37) % 90}%`,
            top:  `${10 + (i * 53) % 80}%`,
            animationDelay: `${(i * 0.4) % 5}s`,
            animationDuration: `${4 + (i * 0.7) % 4}s`,
            width: i % 3 === 0 ? '3px' : '2px',
            height: i % 3 === 0 ? '3px' : '2px',
          }}
        />
      ))}

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 grid lg:grid-cols-2 gap-16 items-center w-full">

        {/* ── Left: Text ─────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-sm text-purple-300 mb-8 backdrop-blur-sm"
          >
            <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
            AI yordamchi bilan o'rganing
            <span className="text-xs bg-purple-500/30 px-2 py-0.5 rounded-full">Yangi</span>
          </motion.div>

          <h1 className="text-5xl lg:text-7xl font-bold text-white leading-[1.08] mb-6 tracking-tight">
            <span className="block">O'rganish</span>
            <span className="gradient-text-anim block">yangi darajada</span>
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-lg text-gray-400 mb-10 max-w-lg leading-relaxed"
          >
            Har kurs o'ziga xos AI assistenti bilan keladi. Savollaringizni real vaqtda bering,
            streak saqlang, sertifikat oling.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col sm:flex-row gap-4 mb-12"
          >
            <Link href="/auth/register">
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: '0 0 60px rgba(108,43,217,0.7)' }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-4 rounded-2xl bg-gradient-to-r from-[#6C2BD9] to-[#2563EB] text-white font-semibold text-lg shadow-[0_0_40px_rgba(108,43,217,0.4)] transition-shadow"
              >
                Bepul boshlash →
              </motion.button>
            </Link>
            <Link href="/courses">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-4 rounded-2xl border border-white/20 text-white font-semibold text-lg hover:bg-white/10 backdrop-blur-sm transition-all"
              >
                Kurslarni ko'rish
              </motion.button>
            </Link>
          </motion.div>

          {/* Social proof */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="flex items-center gap-4"
          >
            <div className="flex -space-x-2.5">
              {['#7c3aed','#2563eb','#db2777','#059669','#d97706'].map((color, i) => (
                <div
                  key={i}
                  className="w-9 h-9 rounded-full border-2 border-[#0F0F1A] flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: color }}
                >
                  {['A','B','S','F','N'][i]}
                </div>
              ))}
            </div>
            <div>
              <div className="flex items-center gap-0.5 mb-0.5">
                {[...Array(5)].map((_, i) => <span key={i} className="text-yellow-400 text-sm">★</span>)}
              </div>
              <p className="text-xs text-gray-500">10,000+ talaba ishonadi</p>
            </div>
          </motion.div>
        </motion.div>

        {/* ── Right: 3D Mockup ────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, x: 80 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          className="hidden lg:flex items-center justify-center"
          style={{ perspective: '1200px' }}
        >
          <motion.div
            style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
            className="relative"
          >
            {/* Glow beneath card */}
            <div
              className="absolute inset-0 -bottom-8 blur-3xl rounded-3xl opacity-60"
              style={{ background: 'radial-gradient(ellipse, rgba(108,43,217,0.6) 0%, rgba(37,99,235,0.4) 50%, transparent 70%)' }}
            />

            {/* Main browser mockup */}
            <div
              className="relative w-[500px] rounded-2xl overflow-hidden border border-white/10"
              style={{
                background: 'rgba(16,16,30,0.95)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 40px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)',
              }}
            >
              {/* Browser chrome */}
              <div className="flex items-center gap-2 px-4 py-3.5 border-b border-white/8"
                style={{ background: 'rgba(10,10,20,0.8)' }}>
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                  <div className="w-3 h-3 rounded-full bg-[#febc2e]" />
                  <div className="w-3 h-3 rounded-full bg-[#28c840]" />
                </div>
                <div className="flex-1 mx-3 h-6 rounded-md bg-white/6 flex items-center px-3 gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400" />
                  <span className="text-xs text-gray-500">careermind.uz/learn/turk-tili</span>
                </div>
              </div>

              {/* App content */}
              <div className="flex h-[300px]">
                {/* Sidebar */}
                <div className="w-44 border-r border-white/8 p-3 overflow-hidden"
                  style={{ background: 'rgba(10,10,20,0.5)' }}>
                  <p className="text-[10px] text-gray-600 uppercase tracking-wider mb-3 px-1">Kurs darslari</p>
                  {[
                    { label: '1. Salomlashish', done: true, active: false },
                    { label: '2. Raqamlar', done: true, active: false },
                    { label: '3. Ranglar', done: false, active: true },
                    { label: '4. Meva-sabzavot', done: false, active: false },
                    { label: '5. Kunlar', done: false, active: false },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2 px-2 py-2 rounded-lg text-[11px] mb-1 ${
                        item.active
                          ? 'bg-purple-600/30 text-purple-200 border border-purple-500/30'
                          : 'text-gray-500'
                      }`}
                    >
                      {item.done
                        ? <span className="text-green-400 font-bold">✓</span>
                        : <span className={`w-3.5 h-3.5 rounded-full border flex-shrink-0 ${item.active ? 'border-purple-400' : 'border-gray-700'}`} />
                      }
                      <span className="truncate">{item.label}</span>
                    </div>
                  ))}
                </div>

                {/* Main content */}
                <div className="flex-1 p-4 flex flex-col gap-3">
                  {/* Video */}
                  <div className="relative rounded-xl overflow-hidden"
                    style={{ background: 'linear-gradient(135deg, #2d1b69, #1e3a8a)', height: '130px' }}>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center border border-white/30 cursor-pointer"
                      >
                        <span className="text-white text-xl ml-1">▶</span>
                      </motion.div>
                    </div>
                    <div className="absolute top-2 right-2 text-[10px] text-white/60 bg-black/30 px-2 py-0.5 rounded">
                      5:42
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                      <div className="h-full w-2/5 bg-purple-400" />
                    </div>
                  </div>

                  {/* Progress */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-gray-500">Kurs progressi</span>
                      <span className="text-purple-400 font-medium">65%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: '65%' }}
                        transition={{ delay: 1, duration: 1.5, ease: 'easeOut' }}
                        className="h-full rounded-full"
                        style={{ background: 'linear-gradient(90deg, #6C2BD9, #2563EB)' }}
                      />
                    </div>
                  </div>

                  {/* AI chat preview */}
                  <div className="rounded-xl border border-purple-500/20 p-3"
                    style={{ background: 'rgba(108,43,217,0.08)' }}>
                    <div className="flex items-center gap-1.5 mb-2">
                      <div className="w-4 h-4 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-[8px]">🤖</div>
                      <span className="text-[10px] text-purple-300 font-medium">AI Yordamchi</span>
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                    </div>
                    <p className="text-[11px] text-gray-400 leading-relaxed">
                      "Merhaba" — bu "Salom" degani. Yanada mashq uchun...
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating badge: streak */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-5 -right-10 rounded-2xl px-4 py-3 border border-white/20"
              style={{
                background: 'rgba(16,16,30,0.9)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                transform: 'translateZ(50px)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🔥</span>
                <div>
                  <div className="text-sm font-bold text-white">12 kun streak!</div>
                  <div className="text-[10px] text-gray-400">Bugun ham o'qing</div>
                </div>
              </div>
            </motion.div>

            {/* Floating badge: XP */}
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
              className="absolute -bottom-5 -left-10 rounded-2xl px-4 py-3 border border-white/20"
              style={{
                background: 'rgba(16,16,30,0.9)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                transform: 'translateZ(50px)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🏆</span>
                <div>
                  <div className="text-sm font-bold text-white">+200 XP qazonildi</div>
                  <div className="text-[10px] text-gray-400">Kurs tugallandi!</div>
                </div>
              </div>
            </motion.div>

            {/* Floating badge: rating */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
              className="absolute top-1/3 -right-14 rounded-2xl px-3 py-2.5 border border-white/20"
              style={{
                background: 'rgba(16,16,30,0.9)',
                backdropFilter: 'blur(16px)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                transform: 'translateZ(30px)',
              }}
            >
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => <span key={i} className="text-yellow-400 text-xs">★</span>)}
              </div>
              <div className="text-xs font-bold text-white">4.9 / 5</div>
              <div className="text-[10px] text-gray-500">1,240 baho</div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-gray-600"
      >
        <span className="text-xs tracking-widest uppercase">Pastga</span>
        <div className="w-5 h-9 rounded-full border-2 border-gray-700 flex items-start justify-center pt-2">
          <motion.div
            animate={{ y: [0, 12, 0], opacity: [1, 0, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-1 h-2 rounded-full bg-gray-500"
          />
        </div>
      </motion.div>
    </section>
  );
}
