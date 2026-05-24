import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CertificatesService } from '../certificates/certificates.service';
import { BadgeType } from '@prisma/client';
import { UpdateProgressDto } from './dto/update-progress.dto';

const COMPLETION_THRESHOLD = 80; // % watched to mark as completed

@Injectable()
export class EnrollmentsService {
  private readonly logger = new Logger(EnrollmentsService.name);

  constructor(
    private prisma: PrismaService,
    private certificates: CertificatesService,
  ) {}

  // ─── My enrolled courses ──────────────────────────────────────────────────

  async findMyEnrollments(userId: string) {
    return this.prisma.enrollment.findMany({
      where: { userId },
      orderBy: { enrolledAt: 'desc' },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            shortDescription: true,
            thumbnailUrl: true,
            level: true,
            lessonsCount: true,
            durationMinutes: true,
            instructor: { select: { id: true, fullName: true, avatarUrl: true } },
            modules: {
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                title: true,
                orderIndex: true,
                lessons: {
                  orderBy: { orderIndex: 'asc' },
                  select: { id: true, title: true, type: true, orderIndex: true, isFreePreview: true, videoDurationSec: true },
                },
              },
            },
          },
        },
      },
    });
  }

  // ─── Enrollment detail with per-lesson progress ───────────────────────────

  async findEnrollmentDetail(userId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) throw new NotFoundException('Kursga yozilmagansiz');

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          orderBy: { orderIndex: 'asc' },
          include: {
            lessons: {
              orderBy: { orderIndex: 'asc' },
              include: {
                lessonProgress: { where: { userId } },
              },
            },
          },
        },
        instructor: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });

    return { enrollment, course };
  }

  // ─── Update lesson progress ───────────────────────────────────────────────

  async updateProgress(
    userId: string,
    courseId: string,
    lessonId: string,
    dto: UpdateProgressDto,
  ) {
    // Verify enrollment
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });

    // Free preview lessons can be accessed without enrollment
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { select: { courseId: true } } },
    });
    if (!lesson) throw new NotFoundException('Dars topilmadi');
    if (lesson.module.courseId !== courseId) throw new ForbiddenException();
    if (!enrollment && !lesson.isFreePreview) throw new ForbiddenException('Kursga yozilmagansiz');

    const wasCompleted = await this.prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
      select: { isCompleted: true },
    });

    const nowCompleted = dto.watchedPercent >= COMPLETION_THRESHOLD;
    const justCompleted = nowCompleted && !wasCompleted?.isCompleted;

    const progress = await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: {
        userId,
        lessonId,
        watchedPercent: dto.watchedPercent,
        isCompleted: nowCompleted,
      },
      update: {
        watchedPercent: dto.watchedPercent,
        ...(nowCompleted && { isCompleted: true }),
      },
    });

    // Only run side-effects if user is enrolled and lesson was just completed
    if (enrollment && justCompleted) {
      const [courseProgress, user] = await Promise.all([
        this.recalculateCourseProgress(userId, courseId),
        this.prisma.user.findUnique({
          where: { id: userId },
          select: { streakDays: true, lastStudyDate: true, totalXp: true, telegramChatId: true },
        }),
      ]);

      if (user) {
        await this.applyGameification(userId, user, courseId, courseProgress);
      }
    }

    return progress;
  }

  // ─── Course progress summary ──────────────────────────────────────────────

  async getCourseProgress(userId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) throw new NotFoundException('Kursga yozilmagansiz');

    const [total, completed] = await Promise.all([
      this.prisma.lesson.count({ where: { module: { courseId } } }),
      this.prisma.lessonProgress.count({
        where: { userId, isCompleted: true, lesson: { module: { courseId } } },
      }),
    ]);

    return {
      progressPercent: Number(enrollment.progressPercent),
      completedLessons: completed,
      totalLessons: total,
      completedAt: enrollment.completedAt,
    };
  }

  // ─── Recalculate enrollment.progressPercent ───────────────────────────────

  async recalculateCourseProgress(userId: string, courseId: string) {
    const [total, completed] = await Promise.all([
      this.prisma.lesson.count({ where: { module: { courseId } } }),
      this.prisma.lessonProgress.count({
        where: { userId, isCompleted: true, lesson: { module: { courseId } } },
      }),
    ]);

    const pct = total > 0 ? (completed / total) * 100 : 0;

    await this.prisma.enrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data: {
        progressPercent: pct,
        ...(pct >= 100 && { completedAt: new Date() }),
      },
    });

    // Auto-generate certificate when course is 100% complete
    if (pct >= 100) {
      this.certificates.triggerGeneration(userId, courseId).catch((err) =>
        this.logger.error('Certificate trigger failed', err),
      );
    }

    return pct;
  }

  // ─── Gamification: streak, XP, badges ────────────────────────────────────

  private async applyGameification(
    userId: string,
    user: { streakDays: number; lastStudyDate: Date | null; totalXp: number; telegramChatId: bigint | null },
    courseId: string,
    courseProgress: number,
  ) {
    const { newStreakDays, xpGain } = this.calcStreak(user);
    const totalXp = user.totalXp + xpGain + 15; // +15 for lesson completion

    await this.prisma.user.update({
      where: { id: userId },
      data: {
        streakDays: newStreakDays,
        lastStudyDate: new Date(),
        totalXp,
      },
    });

    await this.grantBadges(userId, {
      streakDays: newStreakDays,
      courseCompleted: courseProgress >= 100,
      courseId,
    });
  }

  private calcStreak(user: { streakDays: number; lastStudyDate: Date | null }) {
    const today = startOfDay(new Date());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const last = user.lastStudyDate ? startOfDay(new Date(user.lastStudyDate)) : null;

    let newStreakDays = user.streakDays;
    let xpGain = 0;

    if (!last || last < yesterday) {
      newStreakDays = 1; // reset
    } else if (last.getTime() === yesterday.getTime()) {
      newStreakDays = user.streakDays + 1; // continue
      // streak bonus every 7 days
      if (newStreakDays % 7 === 0) xpGain += 50;
    }
    // last === today → already studied, no change

    return { newStreakDays, xpGain };
  }

  private async grantBadges(
    userId: string,
    ctx: { streakDays: number; courseCompleted: boolean; courseId: string },
  ) {
    const toGrant: BadgeType[] = [];

    // FIRST_LESSON — any lesson ever completed
    const anyProgress = await this.prisma.lessonProgress.count({
      where: { userId, isCompleted: true },
    });
    if (anyProgress === 1) toGrant.push(BadgeType.FIRST_LESSON);

    // Streak badges
    if (ctx.streakDays >= 7) toGrant.push(BadgeType.STREAK_7);
    if (ctx.streakDays >= 30) toGrant.push(BadgeType.STREAK_30);

    // COURSE_COMPLETE
    if (ctx.courseCompleted) toGrant.push(BadgeType.COURSE_COMPLETE);

    // FAST_LEARNER — 5+ lessons completed today
    const todayStart = startOfDay(new Date());
    const todayCompleted = await this.prisma.lessonProgress.count({
      where: {
        userId,
        isCompleted: true,
        updatedAt: { gte: todayStart },
      },
    });
    if (todayCompleted >= 5) toGrant.push(BadgeType.FAST_LEARNER);

    // NIGHT_OWL — studying after 23:00
    if (new Date().getHours() >= 23) toGrant.push(BadgeType.NIGHT_OWL);

    if (toGrant.length === 0) return;

    // Skip already earned badges
    const existing = await this.prisma.userBadge.findMany({
      where: { userId, badge: { in: toGrant } },
      select: { badge: true },
    });
    const existingSet = new Set(existing.map((b) => b.badge));
    const newBadges = toGrant.filter((b) => !existingSet.has(b));

    if (newBadges.length > 0) {
      await this.prisma.userBadge.createMany({
        data: newBadges.map((badge) => ({ userId, badge })),
        skipDuplicates: true,
      });
      this.logger.log(`Badges granted to ${userId}: ${newBadges.join(', ')}`);
    }
  }
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}
