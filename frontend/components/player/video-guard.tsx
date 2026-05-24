'use client';

import { useEffect, useState, useCallback } from 'react';

interface VideoGuardProps {
  userEmail?: string;
  userId?: string;
  children: React.ReactNode;
}

// DevTools detection: docked devtools changes outer vs inner dimensions
function isDevToolsOpen() {
  const W = window.outerWidth  - window.innerWidth;
  const H = window.outerHeight - window.innerHeight;
  return W > 200 || H > 200;
}

export default function VideoGuard({ userEmail, userId, children }: VideoGuardProps) {
  const [devTools, setDevTools] = useState(false);
  const [warned,   setWarned]   = useState(false);

  // ── 1. Keyboard shortcut blocker ───────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Ctrl/Cmd + S, U, P  (save, view-source, print)
      if ((e.ctrlKey || e.metaKey) && ['s','u','p'].includes(e.key.toLowerCase())) {
        e.preventDefault(); e.stopPropagation(); return false;
      }
      // F12
      if (e.key === 'F12') { e.preventDefault(); return false; }
      // Ctrl+Shift+I / J / C  (devtools panels)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i','j','c','k'].includes(e.key.toLowerCase())) {
        e.preventDefault(); return false;
      }
    };

    document.addEventListener('keydown', onKey, { capture: true });
    return () => document.removeEventListener('keydown', onKey, { capture: true });
  }, []);

  // ── 2. DevTools detector ───────────────────────────────────────────────
  useEffect(() => {
    const check = () => {
      const open = isDevToolsOpen();
      setDevTools(open);
      if (open && !warned) setWarned(true);
    };

    const id = setInterval(check, 800);
    window.addEventListener('resize', check);
    return () => { clearInterval(id); window.removeEventListener('resize', check); };
  }, [warned]);

  // ── 3. Disable picture-in-picture on all <video> elements ─────────────
  useEffect(() => {
    const apply = () => {
      document.querySelectorAll('video').forEach((v) => {
        (v as any).disablePictureInPicture = true;
        v.setAttribute('disablePictureInPicture', '');
        v.setAttribute('controlsList', 'nodownload noremoteplayback nofullscreen');
        v.addEventListener('enterpictureinpicture', (ev) => ev.preventDefault(), { once: false });
      });
    };
    apply();
    const id = setInterval(apply, 2000);
    return () => clearInterval(id);
  }, []);

  // ── 4. Block drag (prevents dragging video/images out) ─────────────────
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    document.addEventListener('dragstart', stop);
    return () => document.removeEventListener('dragstart', stop);
  }, []);

  // ── 5. Print / Screenshot-to-PDF protection ───────────────────────────
  useEffect(() => {
    const before = () => {
      document.getElementById('video-guard-print-block')?.remove();
      const div = document.createElement('div');
      div.id = 'video-guard-print-block';
      div.style.cssText = `
        position:fixed;inset:0;z-index:99999;background:#000;
        display:flex;align-items:center;justify-content:center;
        color:#fff;font-size:24px;font-family:sans-serif;
      `;
      div.textContent = '🔒 Kontent himoyalangan — chop etishga ruxsat yo\'q';
      document.body.appendChild(div);
    };
    const after = () => document.getElementById('video-guard-print-block')?.remove();

    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint',  after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint',  after);
    };
  }, []);

  return (
    <div className="relative select-none" onContextMenu={(e) => e.preventDefault()}>
      {children}

      {/* ── DevTools blocker overlay ───────────────────────────────── */}
      {devTools && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-4"
          style={{ background: 'rgba(0,0,0,0.97)', backdropFilter: 'blur(20px)' }}
        >
          <div className="text-6xl animate-pulse">🔒</div>
          <h2 className="text-2xl font-bold text-white">Kontent himoyalangan</h2>
          <p className="text-gray-400 text-sm text-center max-w-xs">
            Developer Tools ochiq. Iltimos yoping va sahifani yangilang.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 px-6 py-2.5 rounded-xl bg-[#6C2BD9] text-white text-sm font-medium hover:bg-[#5a22b8] transition-colors"
          >
            Sahifani yangilash
          </button>
          {userEmail && (
            <p className="text-xs text-gray-600 mt-4">
              Hisobingiz: {userEmail}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
