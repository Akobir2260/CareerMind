import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AdminUserFilterDto } from './dto/admin-user-filter.dto';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
  ) {}

  // ─── My profile ───────────────────────────────────────────────────────────

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        role: true,
        isEmailVerified: true,
        oauthProvider: true,
        streakDays: true,
        lastStudyDate: true,
        totalXp: true,
        learningGoal: true,
        dailyGoalMin: true,
        createdAt: true,
        badges: {
          orderBy: { earnedAt: 'desc' },
        },
      },
    });
    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');

    const [enrollmentsCount, completedCount, lessonsCompleted, certificatesCount] =
      await Promise.all([
        this.prisma.enrollment.count({ where: { userId } }),
        this.prisma.enrollment.count({ where: { userId, completedAt: { not: null } } }),
        this.prisma.lessonProgress.count({ where: { userId, isCompleted: true } }),
        this.prisma.certificate.count({ where: { userId } }),
      ]);

    return {
      ...user,
      stats: {
        enrollmentsCount,
        completedCoursesCount: completedCount,
        lessonsCompleted,
        certificatesCount,
      },
    };
  }

  // ─── Update profile ───────────────────────────────────────────────────────

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { ...dto },
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        learningGoal: true,
        dailyGoalMin: true,
      },
    });
  }

  // ─── Upload avatar ────────────────────────────────────────────────────────

  async uploadAvatar(userId: string, file: Express.Multer.File) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Faqat JPEG, PNG yoki WebP formatlar qabul qilinadi');
    }
    if (file.size > AVATAR_MAX_BYTES) {
      throw new BadRequestException("Rasm hajmi 5 MB dan oshmasligi kerak");
    }

    const ext = file.mimetype.split('/')[1];
    const avatarUrl = await this.storage.upload({
      folder: `avatars/${userId}`,
      filename: `avatar.${ext}`,
      buffer: file.buffer,
      mimeType: file.mimetype,
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    });

    return { avatarUrl };
  }

  // ─── Change password ──────────────────────────────────────────────────────

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });
    if (!user) throw new NotFoundException();

    if (!user.passwordHash) {
      throw new BadRequestException("OAuth hisobi uchun parol o'zgartirish mumkin emas");
    }

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) throw new BadRequestException("Joriy parol noto'g'ri");

    const hash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: hash },
    });

    return { message: "Parol muvaffaqiyatli o'zgartirildi" };
  }

  // ─── Streak dashboard ─────────────────────────────────────────────────────

  async getStreakDashboard(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        streakDays: true,
        lastStudyDate: true,
        totalXp: true,
        dailyGoalMin: true,
        badges: { orderBy: { earnedAt: 'desc' }, take: 10 },
      },
    });
    if (!user) throw new NotFoundException();

    // Weekly progress: lessons completed each day for last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentProgress = await this.prisma.lessonProgress.findMany({
      where: {
        userId,
        isCompleted: true,
        updatedAt: { gte: sevenDaysAgo },
      },
      select: { updatedAt: true },
    });

    // Group by day
    const dailyMap: Record<string, number> = {};
    for (const p of recentProgress) {
      const day = p.updatedAt.toISOString().slice(0, 10);
      dailyMap[day] = (dailyMap[day] ?? 0) + 1;
    }

    const weeklyActivity = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(sevenDaysAgo);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      return { date: key, lessonsCompleted: dailyMap[key] ?? 0 };
    });

    // XP level: every 500 XP = 1 level
    const level = Math.floor(user.totalXp / 500) + 1;
    const xpToNextLevel = 500 - (user.totalXp % 500);

    return {
      streakDays: user.streakDays,
      lastStudyDate: user.lastStudyDate,
      totalXp: user.totalXp,
      level,
      xpToNextLevel,
      dailyGoalMin: user.dailyGoalMin,
      badges: user.badges,
      weeklyActivity,
    };
  }

  // ─── Leaderboard (top users by XP) ───────────────────────────────────────

  async getLeaderboard(limit = 20) {
    return this.prisma.user.findMany({
      where: { isBlocked: false },
      orderBy: { totalXp: 'desc' },
      take: limit,
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        totalXp: true,
        streakDays: true,
        _count: { select: { certificates: true } },
      },
    });
  }

  // ─── Admin: list users ────────────────────────────────────────────────────

  async adminListUsers(dto: AdminUserFilterDto) {
    const { search, role, isBlocked, page = 1, limit = 20 } = dto;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (role) where.role = role;
    if (isBlocked !== undefined) where.isBlocked = isBlocked;
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          fullName: true,
          avatarUrl: true,
          role: true,
          isEmailVerified: true,
          isBlocked: true,
          totalXp: true,
          createdAt: true,
          _count: { select: { enrollments: true, courses: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { users, total, page, limit };
  }

  // ─── Admin: get user detail ───────────────────────────────────────────────

  async adminGetUser(targetId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetId },
      include: {
        enrollments: {
          include: { course: { select: { id: true, title: true } } },
          orderBy: { enrolledAt: 'desc' },
          take: 10,
        },
        badges: { orderBy: { earnedAt: 'desc' } },
        certificates: { include: { course: { select: { title: true } } } },
        _count: { select: { enrollments: true, courses: true, payments: true } },
      },
    });
    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, oauthId, ...safe } = user as any;
    return safe;
  }

  // ─── Admin: block / unblock ───────────────────────────────────────────────

  async adminSetBlocked(targetId: string, blocked: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id: targetId } });
    if (!user) throw new NotFoundException();
    if (user.role === Role.ADMIN) throw new ForbiddenException("Admin bloklanmaydi");

    await this.prisma.user.update({
      where: { id: targetId },
      data: { isBlocked: blocked },
    });

    return { message: blocked ? 'Foydalanuvchi bloklandi' : 'Blok olib tashlandi' };
  }

  // ─── Admin: change role ───────────────────────────────────────────────────

  async adminChangeRole(targetId: string, role: Role, requesterId: string) {
    if (targetId === requesterId) {
      throw new ForbiddenException("O'z rolingizni o'zgartira olmaysiz");
    }

    const user = await this.prisma.user.findUnique({ where: { id: targetId } });
    if (!user) throw new NotFoundException();

    await this.prisma.user.update({
      where: { id: targetId },
      data: { role },
    });

    return { message: `Rol ${role} ga o'zgartirildi` };
  }

  // ─── Public: instructor profile ───────────────────────────────────────────

  async getInstructorProfile(instructorId: string) {
    const instructor = await this.prisma.user.findUnique({
      where: { id: instructorId, role: { in: [Role.INSTRUCTOR, Role.ADMIN] } },
      select: {
        id: true,
        fullName: true,
        avatarUrl: true,
        totalXp: true,
        createdAt: true,
        courses: {
          where: { status: 'PUBLISHED' },
          select: {
            id: true,
            title: true,
            thumbnailUrl: true,
            ratingAvg: true,
            studentsCount: true,
            level: true,
            price: true,
            discountPrice: true,
          },
        },
        _count: { select: { courses: true } },
      },
    });
    if (!instructor) throw new NotFoundException('Ustoz topilmadi');
    return instructor;
  }
}
