import Link from 'next/link';
import { GraduationCap, Send, Mail, MapPin } from 'lucide-react';
import api from '../lib/api';
import Navbar from '../components/layout/navbar';
import HeroSection from '../components/landing/hero-section';
import StatsSection from '../components/landing/stats-section';
import FeaturesSection from '../components/landing/features-section';
import HowItWorks from '../components/landing/how-it-works';
import CoursesPreview from '../components/landing/courses-preview';
import TestimonialsSection from '../components/landing/testimonials-section';
import CtaSection from '../components/landing/cta-section';
import type { Course } from '../types';

async function getFeaturedCourses(): Promise<Course[]> {
  try {
    const res = await api.get('/courses?status=PUBLISHED&limit=6&sort=popular');
    return res.data?.data ?? [];
  } catch {
    return [];
  }
}

const FOOTER_LINKS = {
  Platforma: [
    { label: 'Kurslar', href: '/courses' },
    { label: 'Dashboard', href: '/dashboard' },
    { label: "Mening kurslarim", href: '/my-courses' },
    { label: 'Sertifikatlar', href: '/certificates' },
  ],
  Hisob: [
    { label: "Ro'yxatdan o'tish", href: '/auth/register' },
    { label: 'Kirish', href: '/auth/login' },
    { label: 'Profil', href: '/profile' },
    { label: 'Sozlamalar', href: '/settings' },
  ],
};

const SOCIAL = [
  {
    href: '#', label: 'Telegram',
    icon: <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.833.941z"/></svg>,
  },
  {
    href: '#', label: 'Instagram',
    icon: <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
  },
  {
    href: '#', label: 'GitHub',
    icon: <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0112 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/></svg>,
  },
  { href: 'mailto:support@careermind.uz', label: 'Email', icon: <Mail className="w-4 h-4" /> },
];

export default async function HomePage() {
  const courses = await getFeaturedCourses();

  return (
    <div className="flex flex-col min-h-screen" style={{ background: '#0F0F1A' }}>
      <Navbar variant="landing" />
      <HeroSection />
      <StatsSection />
      <FeaturesSection />
      <HowItWorks />
      <CoursesPreview courses={courses} />
      <TestimonialsSection />
      <CtaSection />

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer style={{ background: '#080810', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {/* Top gradient line */}
        <div className="h-px w-full"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(108,43,217,0.6), rgba(37,99,235,0.4), transparent)' }} />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          {/* Main footer content */}
          <div className="py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12">

            {/* Brand column */}
            <div className="lg:col-span-2">
              <Link href="/" className="flex items-center gap-2.5 mb-5 w-fit">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <span className="font-bold text-white text-xl">CareerMind</span>
              </Link>
              <p className="text-gray-500 text-sm leading-relaxed max-w-xs mb-6">
                AI yordamchi bilan til o'rganing. Har kurs o'ziga xos AI assistenti,
                streak tizimi va sertifikat bilan birga keladi.
              </p>

              {/* Social links */}
              <div className="flex items-center gap-2">
                {SOCIAL.map(s => (
                  <a key={s.label} href={s.href}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-600 hover:text-purple-400 transition-all"
                    style={{ background: 'rgba(255,255,255,0.05)' }}
                    aria-label={s.label}
                  >
                    {s.icon}
                  </a>
                ))}
              </div>

              {/* Contact */}
              <div className="mt-6 space-y-2 text-xs text-gray-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5" />
                  <span>support@careermind.uz</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Toshkent, O'zbekiston</span>
                </div>
              </div>
            </div>

            {/* Link columns */}
            {Object.entries(FOOTER_LINKS).map(([title, links]) => (
              <div key={title}>
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
                  {title}
                </h4>
                <ul className="space-y-3">
                  {links.map(l => (
                    <li key={l.label}>
                      <Link href={l.href}
                        className="text-sm text-gray-500 hover:text-white transition-colors">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4"
            style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <p className="text-xs text-gray-600">
              © 2026 CareerMind. Barcha huquqlar himoyalangan.
            </p>
            <div className="flex items-center gap-6 text-xs text-gray-600">
              <a href="#" className="hover:text-gray-400 transition-colors">Maxfiylik siyosati</a>
              <a href="#" className="hover:text-gray-400 transition-colors">Foydalanish shartlari</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
