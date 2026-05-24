'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, LogOut, User, GraduationCap, LayoutDashboard, Menu, X, Settings } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuthStore } from '../../lib/store';
import { cn } from '../../lib/utils';
import api from '../../lib/api';
import Button from '../ui/button';

export default function Navbar({ variant = 'default' }: { variant?: 'default' | 'landing' }) {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (variant !== 'landing') return;
    const onScroll = () => setScrolled(window.scrollY > 64);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [variant]);

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    logout();
    router.push('/');
  };

  return (
    <nav className={cn(
      'sticky top-0 z-50 transition-all duration-300',
      variant === 'landing' && !scrolled
        ? 'border-transparent bg-transparent'
        : 'border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-xl',
    )}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#6C2BD9] to-[#2563EB] flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </div>
            <span className="text-[var(--text-primary)]">CareerMind</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <Link href="/courses" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
              Kurslar
            </Link>
            {user && (
              <>
                <Link href="/dashboard" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                  Dashboard
                </Link>
                <Link href="/my-courses" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                  Mening kurslarim
                </Link>
              </>
            )}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                {/* Streak */}
                {user.streakDays > 0 && (
                  <span className="flex items-center gap-1 text-sm text-yellow-400 font-medium">
                    🔥 {user.streakDays}
                  </span>
                )}
                {/* XP */}
                <span className="text-xs text-[var(--text-muted)] font-medium">
                  {user.totalXp} XP
                </span>

                {/* User dropdown */}
                <div className="relative group">
                  <button className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-white/10 transition-colors">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-[#6C2BD9] flex items-center justify-center text-white text-xs font-bold">
                        {user.fullName[0]}
                      </div>
                    )}
                    <span className="text-sm text-[var(--text-primary)]">{user.fullName.split(' ')[0]}</span>
                  </button>

                  {/* Dropdown */}
                  <div className="absolute right-0 top-full mt-1 w-48 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                    <div className="p-1">
                      <Link href="/profile" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]">
                        <User className="w-4 h-4" /> Profil
                      </Link>
                      <Link href="/certificates" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]">
                        <GraduationCap className="w-4 h-4" /> Sertifikatlar
                      </Link>
                      {user.role === 'INSTRUCTOR' && (
                        <Link href="/instructor/courses" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]">
                          <LayoutDashboard className="w-4 h-4" /> Ustoz panel
                        </Link>
                      )}
                      <Link href="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-white/10 hover:text-[var(--text-primary)]">
                        <Settings className="w-4 h-4" /> Sozlamalar
                      </Link>
                      <hr className="my-1 border-[var(--border)]" />
                      <button
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
                      >
                        <LogOut className="w-4 h-4" /> Chiqish
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <Link href="/auth/login">
                  <Button variant="ghost" size="sm">Kirish</Button>
                </Link>
                <Link href="/auth/register">
                  <Button size="sm">Ro'yxatdan o'tish</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 text-[var(--text-secondary)]"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 space-y-2">
          <Link href="/courses" className="block py-2 text-sm text-[var(--text-secondary)]" onClick={() => setMenuOpen(false)}>
            Kurslar
          </Link>
          {user ? (
            <>
              <Link href="/dashboard" className="block py-2 text-sm text-[var(--text-secondary)]" onClick={() => setMenuOpen(false)}>
                Dashboard
              </Link>
              <Link href="/my-courses" className="block py-2 text-sm text-[var(--text-secondary)]" onClick={() => setMenuOpen(false)}>
                Mening kurslarim
              </Link>
              <button onClick={handleLogout} className="block w-full text-left py-2 text-sm text-red-400">
                Chiqish
              </button>
            </>
          ) : (
            <div className="flex gap-3 pt-2">
              <Link href="/auth/login" className="flex-1">
                <Button variant="outline" size="sm" className="w-full">Kirish</Button>
              </Link>
              <Link href="/auth/register" className="flex-1">
                <Button size="sm" className="w-full">Ro'yxatdan o'tish</Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
