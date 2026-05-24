'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { X, Trophy, Star, ArrowRight } from 'lucide-react';

interface Props {
  courseTitle: string;
  courseId: string;
  onClose: () => void;
}

function Confetti() {
  const pieces = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 2}s`,
    duration: `${2 + Math.random() * 2}s`,
    color: ['#6C2BD9','#2563EB','#10B981','#F59E0B','#EC4899','#8B5CF6'][i % 6],
    size: `${4 + Math.random() * 6}px`,
    rotate: `${Math.random() * 360}deg`,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="absolute top-0"
          style={{
            left: p.left,
            width: p.size,
            height: p.size,
            background: p.color,
            borderRadius: p.id % 3 === 0 ? '50%' : '2px',
            transform: `rotate(${p.rotate})`,
            animation: `confetti-fall ${p.duration} ${p.delay} ease-in forwards`,
          }}
        />
      ))}
    </div>
  );
}

export default function CompletionModal({ courseTitle, courseId, onClose }: Props) {
  const [show, setShow] = useState(false);
  useEffect(() => { setTimeout(() => setShow(true), 100); }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl overflow-hidden text-center"
            style={{ background: 'linear-gradient(135deg, #1a0a35, #0a1535)' }}
          >
            <Confetti />

            {/* Close */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white/60 hover:bg-white/20 z-10"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Content */}
            <div className="relative z-10 px-8 py-10">
              {/* Trophy */}
              <motion.div
                animate={{ rotate: [-10, 10, -10], scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: 2 }}
                className="text-7xl mb-6 inline-block"
              >
                🏆
              </motion.div>

              <h2 className="text-3xl font-bold text-white mb-3">Tabriklaymiz!</h2>
              <p className="text-gray-400 mb-2 text-sm">Siz kursni muvaffaqiyatli tugatdingiz</p>
              <p className="text-white font-semibold text-lg mb-8">"{courseTitle}"</p>

              {/* Stars */}
              <div className="flex justify-center gap-2 mb-8">
                {[0, 150, 300].map((delay) => (
                  <motion.div
                    key={delay}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: delay / 1000, type: 'spring', stiffness: 200 }}
                  >
                    <Star className="w-8 h-8 fill-yellow-400 text-yellow-400" />
                  </motion.div>
                ))}
              </div>

              {/* Badges */}
              <div className="flex gap-3 justify-center mb-8">
                {['🎓 Kurs tugallandi', '📜 Sertifikat tayyor'].map((badge) => (
                  <div
                    key={badge}
                    className="px-4 py-2 rounded-full text-xs font-semibold text-white border border-white/20"
                    style={{ background: 'rgba(108,43,217,0.3)' }}
                  >
                    {badge}
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div className="flex flex-col gap-3">
                <Link href="/certificates">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="w-full py-3.5 rounded-2xl font-bold text-white flex items-center justify-center gap-2"
                    style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}
                  >
                    Sertifikatni ko'rish <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </Link>
                <Link href="/courses">
                  <button className="w-full py-3 rounded-2xl text-sm text-gray-400 hover:text-white border border-white/10 hover:bg-white/8 transition-colors">
                    Boshqa kurslarni ko'rish
                  </button>
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
