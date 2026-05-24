'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useInView } from 'framer-motion';
import CourseCard from '../course/course-card';
import type { Course } from '../../types';

export default function CoursesPreview({ courses }: { courses: Course[] }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });

  if (!courses.length) return null;

  return (
    <section ref={ref} className="py-24"
      style={{ background: 'linear-gradient(180deg, #0F0F1A 0%, #0a0a15 100%)' }}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-12 gap-4"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-4 py-1.5 text-sm text-green-300 mb-4">
              🔥 Tanlangan kurslar
            </div>
            <h2 className="text-4xl font-bold text-white">
              Eng <span className="gradient-text-anim">mashhur</span> kurslar
            </h2>
          </div>
          <Link href="/courses">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-3 rounded-xl border border-white/15 text-gray-300 text-sm font-medium hover:bg-white/8 hover:text-white transition-all flex-shrink-0"
            >
              Barchasini ko'rish →
            </motion.button>
          </Link>
        </motion.div>

        {/* Course grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.slice(0, 6).map((course, i) => (
            <motion.div
              key={course.id}
              initial={{ opacity: 0, y: 50 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: i * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <CourseCard course={course} />
            </motion.div>
          ))}
        </div>

        {/* Empty state */}
        {courses.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <div className="text-5xl mb-4">📚</div>
            <p>Kurslar tez orada qo'shiladi</p>
          </div>
        )}
      </div>
    </section>
  );
}
