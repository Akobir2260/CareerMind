'use client';

import { useEffect, useRef, useCallback, useState, useMemo } from 'react';

interface YouTubePlayerProps {
  videoId: string;
  onProgress?: (percent: number) => void;
  onComplete?: () => void;
  onEnded?: () => void;
  userEmail?: string;
  userId?: string;
  speed?: number;
}

declare global {
  interface Window { YT: any; onYouTubeIframeAPIReady: () => void; }
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

// Generate 4 watermark positions that rotate slowly
const WM_POSITIONS = [
  { top: '10%',  left: '5%',   rotate: '-8deg'  },
  { top: '70%',  right: '5%',  rotate: '6deg'   },
  { top: '35%',  left: '40%',  rotate: '-3deg'  },
  { top: '80%',  left: '15%',  rotate: '10deg'  },
];

export default function YouTubePlayer({
  videoId, onProgress, onComplete, onEnded,
  userEmail, userId, speed = 1,
}: YouTubePlayerProps) {
  const containerRef  = useRef<HTMLDivElement>(null);
  const playerRef     = useRef<any>(null);
  const intervalRef   = useRef<ReturnType<typeof setInterval> | null>(null);
  const completedRef  = useRef(false);
  const [currentSpeed, setCurrentSpeed] = useState(speed);
  const [wmIndex, setWmIndex] = useState(0);

  // Watermark text: truncate email for readability
  const wmText = useMemo(() => {
    if (!userEmail) return null;
    const short = userEmail.length > 30
      ? userEmail.slice(0, 14) + '…' + userEmail.slice(-8)
      : userEmail;
    return userId ? `${short} · ${userId.slice(0, 8)}` : short;
  }, [userEmail, userId]);

  // Rotate watermark position every 8 seconds (harder to static-crop)
  useEffect(() => {
    if (!wmText) return;
    const id = setInterval(() => setWmIndex((i) => (i + 1) % WM_POSITIONS.length), 8000);
    return () => clearInterval(id);
  }, [wmText]);

  const startTracking = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      const p = playerRef.current;
      if (!p?.getCurrentTime) return;
      const pct = (p.getCurrentTime() / p.getDuration()) * 100;
      onProgress?.(pct);
      if (pct >= 80 && !completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
    }, 5000);
  }, [onProgress, onComplete]);

  useEffect(() => {
    completedRef.current = false;

    const loadPlayer = () => {
      if (!containerRef.current) return;
      const div = document.createElement('div');
      div.id = `yt-${videoId}-${Date.now()}`;
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(div);

      playerRef.current = new window.YT.Player(div.id, {
        videoId,
        playerVars: {
          rel:             0,
          modestbranding:  1,
          iv_load_policy:  3,
          disablekb:       1,  // Disable keyboard shortcuts inside player
          fs:              1,  // Allow fullscreen (better UX)
          cc_load_policy:  0,
          origin:          window.location.origin,
        },
        events: {
          onReady: (e: any) => {
            e.target.setPlaybackRate(currentSpeed);
            // Disable PiP on the underlying video element
            try {
              const iframe = e.target.getIframe() as HTMLIFrameElement;
              if (iframe?.contentDocument) {
                iframe.contentDocument.querySelectorAll('video').forEach((v: HTMLVideoElement) => {
                  (v as any).disablePictureInPicture = true;
                  v.setAttribute('disablePictureInPicture', '');
                });
              }
            } catch {} // cross-origin — expected to fail, best-effort
          },
          onStateChange: (e: any) => {
            if (e.data === window.YT.PlayerState.PLAYING) startTracking();
            if (e.data === window.YT.PlayerState.PAUSED)  clearInterval(intervalRef.current!);
            if (e.data === window.YT.PlayerState.ENDED) {
              clearInterval(intervalRef.current!);
              if (!completedRef.current) { completedRef.current = true; onComplete?.(); }
              onEnded?.();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      loadPlayer();
    } else {
      if (!document.getElementById('yt-api-script')) {
        const s = document.createElement('script');
        s.id  = 'yt-api-script';
        s.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(s);
      }
      window.onYouTubeIframeAPIReady = loadPlayer;
    }

    return () => { clearInterval(intervalRef.current!); playerRef.current?.destroy?.(); };
  }, [videoId]);

  const changeSpeed = (s: number) => {
    setCurrentSpeed(s);
    playerRef.current?.setPlaybackRate?.(s);
  };

  const pos = WM_POSITIONS[wmIndex];

  return (
    <div
      className="relative w-full bg-black rounded-xl overflow-hidden group select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Player mount */}
      <div className="aspect-video">
        <div
          ref={containerRef}
          className="w-full h-full [&>div]:w-full [&>div]:h-full [&>iframe]:w-full [&>iframe]:h-full"
        />
      </div>

      {/* ── Right-click block overlay (transparent, only around edges) ── */}
      {/* Covers the edges so right-click on frame border is blocked      */}
      <div
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          background: 'transparent',
          // Block right-click on this layer via onContextMenu on parent ✓
        }}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* ── Speed selector ────────────────────────────────────────────── */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
        {SPEEDS.map((s) => (
          <button
            key={s}
            onClick={() => changeSpeed(s)}
            className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition-colors ${
              currentSpeed === s
                ? 'bg-[#6C2BD9] text-white'
                : 'bg-black/70 text-gray-300 hover:bg-black/90'
            }`}
          >
            {s}x
          </button>
        ))}
      </div>

      {/* ── Moving watermark ──────────────────────────────────────────── */}
      {wmText && (
        <div
          key={wmIndex}
          className="absolute pointer-events-none select-none z-20 transition-all duration-1000"
          style={{
            top:    pos.top,
            left:   (pos as any).left,
            right:  (pos as any).right,
            bottom: (pos as any).bottom,
            transform: `rotate(${pos.rotate})`,
          }}
        >
          <span
            className="text-white/20 font-mono text-[11px] leading-none tracking-wider whitespace-nowrap"
            style={{ textShadow: '0 0 6px rgba(0,0,0,0.8)' }}
          >
            {wmText}
          </span>
        </div>
      )}
    </div>
  );
}
