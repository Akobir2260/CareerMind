import Link from 'next/link';
import { Star, Users, Clock, BookOpen, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatPrice, formatDuration, levelLabel } from '../../lib/utils';
import type { Course } from '../../types';

const LEVEL_STYLE: Record<string, { bg: string; color: string }> = {
  BEGINNER:     { bg: 'rgba(16,185,129,0.2)',  color: '#34d399' },
  INTERMEDIATE: { bg: 'rgba(245,158,11,0.2)',  color: '#fbbf24' },
  ADVANCED:     { bg: 'rgba(239,68,68,0.2)',   color: '#f87171' },
};

interface CourseCardProps {
  course: Course;
  enrollment?: { progressPercent: number };
  className?: string;
}

export default function CourseCard({ course, enrollment }: CourseCardProps) {
  const discount   = course.discountPrice && course.discountPrice < course.price;
  const isFree     = (course.discountPrice ?? course.price) === 0;
  const lvStyle    = LEVEL_STYLE[course.level] ?? { bg: 'rgba(108,43,217,0.2)', color: '#a78bfa' };
  const initials   = course.instructor?.fullName?.[0]?.toUpperCase() ?? 'U';

  return (
    <Link href={`/courses/${course.id}`} className="group block">
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ duration: 0.2 }}
        className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden
                   hover:border-[#6C2BD9]/40 hover:shadow-xl transition-all duration-300"
        style={{ '--tw-shadow-color': 'rgba(108,43,217,0.12)' } as any}
      >
        {/* Thumbnail */}
        <div className="relative aspect-video overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #1A1A2E, #16213E)' }}>
          {course.thumbnailUrl ? (
            <img
              src={course.thumbnailUrl}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="w-10 h-10 text-white/20" />
            </div>
          )}

          {/* Bottom gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

          {/* Level badge */}
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold"
            style={{ background: lvStyle.bg, color: lvStyle.color, backdropFilter: 'blur(8px)' }}>
            {levelLabel(course.level)}
          </div>

          {/* AI badge */}
          {course.aiEnabled && (
            <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{ background: 'rgba(108,43,217,0.85)', color: '#e9d5ff', backdropFilter: 'blur(8px)' }}>
              <Zap className="w-3 h-3" /> AI
            </div>
          )}

          {/* Price tag (bottom left) */}
          {!enrollment && (
            <div className="absolute bottom-3 left-3 flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-sm font-bold text-white"
                style={{
                  background: isFree
                    ? 'rgba(16,185,129,0.9)'
                    : 'rgba(0,0,0,0.75)',
                  backdropFilter: 'blur(8px)',
                }}>
                {formatPrice(course.discountPrice ?? course.price)}
              </span>
              {discount && (
                <span className="text-xs text-white/50 line-through">
                  {formatPrice(course.price)}
                </span>
              )}
            </div>
          )}

          {/* Progress bar (enrolled) */}
          {enrollment && (
            <>
              <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold text-white"
                style={{ background: 'rgba(16,185,129,0.85)', backdropFilter: 'blur(8px)' }}>
                {Math.round(enrollment.progressPercent)}% ✓
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                <div className="h-full bg-[#10B981] transition-all"
                  style={{ width: `${enrollment.progressPercent}%` }} />
              </div>
            </>
          )}
        </div>

        {/* Body */}
        <div className="p-4">
          {/* Title */}
          <h3 className="font-bold text-[var(--text-primary)] line-clamp-2 mb-1.5 text-sm
                         group-hover:text-[#6C2BD9] transition-colors leading-snug">
            {course.title}
          </h3>

          {/* Short desc */}
          {course.shortDescription && (
            <p className="text-xs text-[var(--text-muted)] line-clamp-2 mb-3 leading-relaxed">
              {course.shortDescription}
            </p>
          )}

          {/* Instructor */}
          <div className="flex items-center gap-2 mb-3">
            {course.instructor?.avatarUrl ? (
              <img src={course.instructor.avatarUrl} alt=""
                className="w-5 h-5 rounded-full object-cover" />
            ) : (
              <div className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0"
                style={{ background: 'linear-gradient(135deg, #6C2BD9, #2563EB)' }}>
                {initials}
              </div>
            )}
            <span className="text-xs text-[var(--text-muted)] truncate">
              {course.instructor?.fullName}
            </span>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
            {course.ratingAvg > 0 && (
              <span className="flex items-center gap-0.5 text-yellow-400 font-semibold">
                <Star className="w-3 h-3 fill-current" />
                {Number(course.ratingAvg).toFixed(1)}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {course.studentsCount.toLocaleString()}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDuration(course.durationMinutes)}
            </span>
            {course.lessonsCount > 0 && (
              <span className="ml-auto">{course.lessonsCount} dars</span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
