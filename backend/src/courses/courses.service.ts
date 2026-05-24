import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { CourseStatus, Role, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { generateCourseSystemPrompt } from '../ai-chat/ai-chat.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseFilterDto } from './dto/course-filter.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { CreateRatingDto } from './dto/create-rating.dto';
import { CreateCommentDto } from './dto/create-comment.dto';

type AuthUser = { id: string; role: Role };

// Kurs kartasi uchun umumiy select
const COURSE_CARD_SELECT = {
  id: true,
  title: true,
  shortDescription: true,
  thumbnailUrl: true,
  price: true,
  discountPrice: true,
  level: true,
  language: true,
  status: true,
  durationMinutes: true,
  lessonsCount: true,
  studentsCount: true,
  ratingAvg: true,
  aiEnabled: true,
  createdAt: true,
  instructor: { select: { id: true, fullName: true, avatarUrl: true } },
  category: { select: { id: true, name: true, slug: true } },
};

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  // ─── Catalog ──────────────────────────────────────────────────────────────

  async findAll(filters: CourseFilterDto, userId?: string, userRole?: Role) {
    const { page = 1, limit = 12, search, categoryId, level, language, minPrice, maxPrice, sort, status } = filters;
    const skip = (page - 1) * limit;

    // Admin barcha statuslarni ko'radi; public default PUBLISHED
    const statusFilter = userRole === Role.ADMIN && !status ? undefined : (status ?? CourseStatus.PUBLISHED);

    const where: object = {
      ...(statusFilter !== undefined && { status: statusFilter }),
      ...(categoryId && { categoryId }),
      ...(level && { level }),
      ...(language && { language }),
      ...(minPrice !== undefined || maxPrice !== undefined) && {
        price: {
          ...(minPrice !== undefined && { gte: minPrice }),
          ...(maxPrice !== undefined && { lte: maxPrice }),
        },
      },
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { shortDescription: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const orderBy = this.buildOrderBy(sort);

    const [courses, total] = await this.prisma.$transaction([
      this.prisma.course.findMany({
        where,
        select: COURSE_CARD_SELECT,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.course.count({ where }),
    ]);

    // Agar foydalanuvchi login bo'lgan bo'lsa, har bir kurs uchun enrollment holatini qo'shamiz
    let enrolledCourseIds = new Set<string>();
    if (userId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { userId },
        select: { courseId: true },
      });
      enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));
    }

    return {
      data: courses.map((c) => ({
        ...c,
        isEnrolled: enrolledCourseIds.has(c.id),
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ─── Course Detail ────────────────────────────────────────────────────────

  async findOne(id: string, userId?: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        instructor: { select: { id: true, fullName: true, avatarUrl: true } },
        category: { select: { id: true, name: true, slug: true } },
        modules: {
          orderBy: { orderIndex: 'asc' },
          include: {
            lessons: {
              orderBy: { orderIndex: 'asc' },
              select: {
                id: true,
                title: true,
                type: true,
                videoDurationSec: true,
                orderIndex: true,
                isFreePreview: true,
                // youtubeVideoId va content faqat enrolled uchun
                youtubeVideoId: true,
                content: true,
                resources: true,
              },
            },
          },
        },
        ratings: {
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
        },
        _count: { select: { ratings: true } },
      },
    });

    if (!course) throw new NotFoundException('Kurs topilmadi');

    // Faqat published kurslar ommaviy (admin va ustoz o'ziniki ko'ra oladi)
    if (course.status !== CourseStatus.PUBLISHED) {
      if (!userId) throw new NotFoundException('Kurs topilmadi');
      const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
      const isOwner = course.instructorId === userId;
      const isAdmin = user?.role === Role.ADMIN;
      if (!isOwner && !isAdmin) throw new NotFoundException('Kurs topilmadi');
    }

    // Enrollment tekshiruvi
    let isEnrolled = false;
    let progressPercent = 0;
    if (userId) {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: id } },
        select: { progressPercent: true },
      });
      isEnrolled = !!enrollment;
      progressPercent = enrollment ? Number(enrollment.progressPercent) : 0;
    }

    // Enrolled bo'lmaganlar uchun dars kontentini berkitamiz
    const modules = course.modules.map((mod) => ({
      ...mod,
      lessons: mod.lessons.map((lesson) => {
        if (isEnrolled || lesson.isFreePreview) return lesson;
        // Faqat metadata, kontent yo'q
        return {
          id: lesson.id,
          title: lesson.title,
          type: lesson.type,
          videoDurationSec: lesson.videoDurationSec,
          orderIndex: lesson.orderIndex,
          isFreePreview: lesson.isFreePreview,
          youtubeVideoId: null,
          content: null,
          resources: null,
        };
      }),
    }));

    return { ...course, modules, isEnrolled, progressPercent };
  }

  // ─── Lesson ───────────────────────────────────────────────────────────────

  async getLesson(lessonId: string, userId?: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: {
        module: { select: { courseId: true } },
        lessonProgress: userId
          ? { where: { userId }, select: { watchedPercent: true, isCompleted: true } }
          : false,
        comments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            user: { select: { id: true, fullName: true, avatarUrl: true } },
            replies: {
              include: { user: { select: { id: true, fullName: true, avatarUrl: true } } },
            },
          },
          where: { parentId: null },
        },
      },
    });

    if (!lesson) throw new NotFoundException('Dars topilmadi');

    if (!lesson.isFreePreview) {
      if (!userId) throw new ForbiddenException('Bu darsni ko\'rish uchun kursni sotib oling');
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: lesson.module.courseId } },
      });
      if (!enrollment) throw new ForbiddenException('Bu darsni ko\'rish uchun kursni sotib oling');
    }

    const progress = Array.isArray(lesson.lessonProgress) ? lesson.lessonProgress[0] ?? null : null;
    return { ...lesson, progress: progress ?? null };
  }

  // ─── Enrollment check ─────────────────────────────────────────────────────

  async checkEnrollment(courseId: string, userId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
      select: { enrolledAt: true, progressPercent: true, completedAt: true },
    });
    return { isEnrolled: !!enrollment, ...enrollment };
  }

  // ─── Create Course ────────────────────────────────────────────────────────

  async create(dto: CreateCourseDto, instructorId: string) {
    const category = await this.prisma.category.findUnique({ where: { id: dto.categoryId } });
    if (!category) throw new BadRequestException('Kategoriya topilmadi');

    // aiEnabled lekin system prompt berilmagan — avtomatik generatsiya
    const aiSystemPrompt = dto.aiEnabled && !dto.aiSystemPrompt?.trim()
      ? generateCourseSystemPrompt({
          title: dto.title,
          language: dto.language,
          description: dto.description,
          level: dto.level,
          categoryName: category.name,
        })
      : (dto.aiSystemPrompt ?? null);

    return this.prisma.course.create({
      data: {
        ...dto,
        price: dto.price,
        discountPrice: dto.discountPrice ?? null,
        instructorId,
        aiSystemPrompt,
      },
      select: COURSE_CARD_SELECT,
    });
  }

  // ─── Update Course ────────────────────────────────────────────────────────

  async update(id: string, dto: UpdateCourseDto, user: AuthUser) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      select: { id: true, instructorId: true, status: true, title: true, language: true, description: true, level: true, categoryId: true, aiSystemPrompt: true },
    });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    this.assertOwnerOrAdmin(course.instructorId, user);

    // aiEnabled yoqildi lekin system prompt yo'q — avtomatik generatsiya
    let aiSystemPrompt = dto.aiSystemPrompt;
    if (dto.aiEnabled && !dto.aiSystemPrompt?.trim() && !course.aiSystemPrompt) {
      const category = course.categoryId
        ? await this.prisma.category.findUnique({ where: { id: course.categoryId } })
        : null;
      aiSystemPrompt = generateCourseSystemPrompt({
        title: dto.title ?? course.title,
        language: dto.language ?? course.language,
        description: dto.description ?? course.description,
        level: dto.level ?? course.level,
        categoryName: category?.name ?? null,
      });
    }

    return this.prisma.course.update({
      where: { id },
      data: { ...(dto as object), ...(aiSystemPrompt !== undefined && { aiSystemPrompt }) },
      select: COURSE_CARD_SELECT,
    });
  }

  // ─── Delete Course ────────────────────────────────────────────────────────

  async remove(id: string, user: AuthUser) {
    const course = await this.findCourseOrThrow(id);
    if (user.role !== Role.ADMIN) throw new ForbiddenException('Faqat admin o\'chira oladi');

    // Cascade: modules, lessons, enrollments, payments ham o'chadi (Prisma schema da)
    await this.prisma.course.delete({ where: { id } });
    return { message: 'Kurs o\'chirildi' };
  }

  // ─── Modules ──────────────────────────────────────────────────────────────

  async addModule(courseId: string, dto: CreateModuleDto, user: AuthUser) {
    const course = await this.findCourseOrThrow(courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    const orderIndex = dto.orderIndex ?? (await this.getNextModuleOrder(courseId));

    return this.prisma.module.create({
      data: { courseId, title: dto.title, orderIndex },
    });
  }

  async updateModule(moduleId: string, dto: Partial<CreateModuleDto>, user: AuthUser) {
    const mod = await this.findModuleOrThrow(moduleId);
    const course = await this.findCourseOrThrow(mod.courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    return this.prisma.module.update({
      where: { id: moduleId },
      data: dto,
    });
  }

  async removeModule(moduleId: string, user: AuthUser) {
    const mod = await this.findModuleOrThrow(moduleId);
    const course = await this.findCourseOrThrow(mod.courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    await this.prisma.module.delete({ where: { id: moduleId } });
    await this.syncCourseMeta(mod.courseId);
    return { message: 'Modul o\'chirildi' };
  }

  async reorderModules(courseId: string, order: { id: string; orderIndex: number }[], user: AuthUser) {
    const course = await this.findCourseOrThrow(courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    await this.prisma.$transaction(
      order.map(({ id, orderIndex }) =>
        this.prisma.module.update({ where: { id }, data: { orderIndex } }),
      ),
    );
    return { message: 'Modullar tartibi yangilandi' };
  }

  // ─── Lessons ──────────────────────────────────────────────────────────────

  async addLesson(moduleId: string, dto: CreateLessonDto, user: AuthUser) {
    const mod = await this.findModuleOrThrow(moduleId);
    const course = await this.findCourseOrThrow(mod.courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    const orderIndex = dto.orderIndex ?? (await this.getNextLessonOrder(moduleId));

    const lesson = await this.prisma.lesson.create({
      data: {
        moduleId,
        title: dto.title,
        type: dto.type,
        youtubeVideoId: dto.youtubeVideoId,
        videoDurationSec: dto.videoDurationSec,
        content: dto.content,
        resources: dto.resources ? JSON.parse(JSON.stringify(dto.resources)) : undefined,
        orderIndex,
        isFreePreview: dto.isFreePreview ?? false,
      },
    });

    await this.syncCourseMeta(mod.courseId);
    return lesson;
  }

  async updateLesson(lessonId: string, dto: Partial<CreateLessonDto>, user: AuthUser) {
    const lesson = await this.findLessonOrThrow(lessonId);
    const mod = await this.findModuleOrThrow(lesson.moduleId);
    const course = await this.findCourseOrThrow(mod.courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    const updated = await this.prisma.lesson.update({
      where: { id: lessonId },
      data: {
        ...dto,
        resources: dto.resources ? JSON.parse(JSON.stringify(dto.resources)) : undefined,
      },
    });

    if (dto.videoDurationSec !== undefined) {
      await this.syncCourseMeta(mod.courseId);
    }
    return updated;
  }

  async removeLesson(lessonId: string, user: AuthUser) {
    const lesson = await this.findLessonOrThrow(lessonId);
    const mod = await this.findModuleOrThrow(lesson.moduleId);
    const course = await this.findCourseOrThrow(mod.courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    await this.prisma.lesson.delete({ where: { id: lessonId } });
    await this.syncCourseMeta(mod.courseId);
    return { message: 'Dars o\'chirildi' };
  }

  async reorderLessons(moduleId: string, order: { id: string; orderIndex: number }[], user: AuthUser) {
    const mod = await this.findModuleOrThrow(moduleId);
    const course = await this.findCourseOrThrow(mod.courseId);
    this.assertOwnerOrAdmin(course.instructorId, user);

    await this.prisma.$transaction(
      order.map(({ id, orderIndex }) =>
        this.prisma.lesson.update({ where: { id }, data: { orderIndex } }),
      ),
    );
    return { message: 'Darslar tartibi yangilandi' };
  }

  // ─── Categories ──────────────────────────────────────────────────────────

  async getCategories() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  // ─── Ratings ─────────────────────────────────────────────────────────────

  async addRating(userId: string, courseId: string, dto: CreateRatingDto) {
    const course = await this.findCourseOrThrow(courseId);
    if (course.status !== CourseStatus.PUBLISHED) {
      throw new NotFoundException('Kurs topilmadi');
    }

    // Faqat enrolled foydalanuvchi reyting qo'ya oladi
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) {
      throw new ForbiddenException('Reyting qo\'yish uchun kursni sotib oling');
    }

    const rating = await this.prisma.$transaction(async (tx) => {
      const r = await tx.rating.upsert({
        where: { userId_courseId: { userId, courseId } },
        create: { userId, courseId, score: dto.score, comment: dto.comment },
        update: { score: dto.score, comment: dto.comment },
      });

      // ratingAvg ni qayta hisoblash
      const agg = await tx.rating.aggregate({
        where: { courseId },
        _avg: { score: true },
        _count: { score: true },
      });

      const avg = agg._avg.score ?? 0;
      await tx.course.update({
        where: { id: courseId },
        data: { ratingAvg: new Prisma.Decimal(avg.toFixed(2)) },
      });

      return r;
    });

    return rating;
  }

  async getRatings(courseId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.rating.findMany({
        where: { courseId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      }),
      this.prisma.rating.count({ where: { courseId } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  // ─── Comments ─────────────────────────────────────────────────────────────

  async addComment(userId: string, lessonId: string, dto: CreateCommentDto) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: { select: { courseId: true } } },
    });
    if (!lesson) throw new NotFoundException('Dars topilmadi');

    // Enrollment tekshiruvi (freePreview bo'lmagan darslar uchun)
    if (!lesson.isFreePreview) {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId, courseId: lesson.module.courseId } },
      });
      if (!enrollment) throw new ForbiddenException('Izoh qoldirish uchun kursni sotib oling');
    }

    // parentId bo'lsa — mavjud ekanligini tekshirish
    if (dto.parentId) {
      const parent = await this.prisma.comment.findUnique({
        where: { id: dto.parentId },
      });
      if (!parent || parent.lessonId !== lessonId) {
        throw new BadRequestException('Noto\'g\'ri parentId');
      }
    }

    return this.prisma.comment.create({
      data: { userId, lessonId, content: dto.content, parentId: dto.parentId ?? null },
      include: {
        user: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
  }

  async getComments(lessonId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.comment.findMany({
        where: { lessonId, parentId: null },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, fullName: true, avatarUrl: true } },
          replies: {
            orderBy: { createdAt: 'asc' },
            include: {
              user: { select: { id: true, fullName: true, avatarUrl: true } },
            },
          },
        },
      }),
      this.prisma.comment.count({ where: { lessonId, parentId: null } }),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async deleteComment(userId: string, commentId: string, userRole: Role) {
    const comment = await this.prisma.comment.findUnique({ where: { id: commentId } });
    if (!comment) throw new NotFoundException('Izoh topilmadi');

    if (comment.userId !== userId && userRole !== Role.ADMIN) {
      throw new ForbiddenException('Faqat o\'z izohingizni o\'chira olasiz');
    }

    await this.prisma.comment.delete({ where: { id: commentId } });
    return { message: 'Izoh o\'chirildi' };
  }

  // ─── Instructor own courses ───────────────────────────────────────────────

  async findMyCoursesAsInstructor(instructorId: string) {
    return this.prisma.course.findMany({
      where: { instructorId },
      select: {
        ...COURSE_CARD_SELECT,
        _count: { select: { enrollments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // ─── Sync helpers ─────────────────────────────────────────────────────────

  async syncCourseMeta(courseId: string) {
    const lessons = await this.prisma.lesson.findMany({
      where: { module: { courseId } },
      select: { videoDurationSec: true },
    });

    const lessonsCount = lessons.length;
    const durationMinutes = Math.floor(
      lessons.reduce((sum, l) => sum + (l.videoDurationSec ?? 0), 0) / 60,
    );

    await this.prisma.course.update({
      where: { id: courseId },
      data: { lessonsCount, durationMinutes },
    });
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private async findCourseOrThrow(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      select: { id: true, instructorId: true, status: true },
    });
    if (!course) throw new NotFoundException('Kurs topilmadi');
    return course;
  }

  private async findModuleOrThrow(id: string) {
    const mod = await this.prisma.module.findUnique({ where: { id } });
    if (!mod) throw new NotFoundException('Modul topilmadi');
    return mod;
  }

  private async findLessonOrThrow(id: string) {
    const lesson = await this.prisma.lesson.findUnique({ where: { id } });
    if (!lesson) throw new NotFoundException('Dars topilmadi');
    return lesson;
  }

  private assertOwnerOrAdmin(instructorId: string, user: AuthUser) {
    if (user.role === Role.ADMIN) return;
    if (instructorId !== user.id) throw new ForbiddenException('Ruxsat yo\'q');
  }

  private buildOrderBy(sort?: string): object {
    switch (sort) {
      case 'popular':   return { studentsCount: 'desc' };
      case 'newest':    return { createdAt: 'desc' };
      case 'price_asc': return { price: 'asc' };
      case 'price_desc':return { price: 'desc' };
      default:          return { studentsCount: 'desc' };
    }
  }

  private async getNextModuleOrder(courseId: string): Promise<number> {
    const last = await this.prisma.module.findFirst({
      where: { courseId },
      orderBy: { orderIndex: 'desc' },
      select: { orderIndex: true },
    });
    return (last?.orderIndex ?? -1) + 1;
  }

  private async getNextLessonOrder(moduleId: string): Promise<number> {
    const last = await this.prisma.lesson.findFirst({
      where: { moduleId },
      orderBy: { orderIndex: 'desc' },
      select: { orderIndex: true },
    });
    return (last?.orderIndex ?? -1) + 1;
  }
}
