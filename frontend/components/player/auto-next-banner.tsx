'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, X } from 'lucide-react';

interface Props {
  nextTitle: string;
  onGo: () => void;
  onCancel: () => void;
  seconds?: number;
}

export default function AutoNextBanner({ nextTitle, onGo, onCancel, seconds = 5 }: Props) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (remaining <= 0) { onGo(); return; }
    const t = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [remaining, onGo]);

  const pct = ((seconds - remaining) / seconds) * 100;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 w-[420px] max-w-[90vw]"
      >
        <div
          className="rounded-2xl border border-white/15 overflow-hidden"
          style={{ background: 'rgba(16,16,30,0.97)', backdropFilter: 'blur(16px)' }}
        >
          {/* Progress bar */}
          <div className="h-1 bg-white/10">
            <motion.div
              className="h-full bg-[#6C2BD9]"
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 1, ease: 'linear' }}
            />
          </div>

          <div className="flex items-center gap-4 px-5 py-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-500 mb-0.5">Keyingi darsga o'tish ({remaining}s)</p>
              <p className="text-sm font-semibold text-white truncate">{nextTitle}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={onCancel}
                className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
              <button
                onClick={onGo}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6C2BD9] text-white text-sm font-semibold hover:bg-[#5a22b8] transition-colors"
              >
                Keyingi <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
