import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

@Injectable()
export class StreakCronService {
  private readonly logger = new Logger(StreakCronService.name);

  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  // Runs every day at 18:00 (UZT = UTC+5, so cron at 13:00 UTC)
  @Cron('0 13 * * *')
  async checkStreaks() {
    this.logger.log('Running daily streak check...');

    const today = startOfDay(new Date());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const threeDaysAgo = new Date(today);
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Users who studied yesterday but not today — streak in danger
    const streakDangerUsers = await this.prisma.user.findMany({
      where: {
        isBlocked: false,
        streakDays: { gt: 0 },
        lastStudyDate: {
          gte: yesterday,
          lt: today,
        },
      },
      select: {
        email: true,
        fullName: true,
        streakDays: true,
        telegramChatId: true,
      },
      take: 1000,
    });

    // Users inactive for 3 days
    const recovery3Days = await this.prisma.user.findMany({
      where: {
        isBlocked: false,
        lastStudyDate: {
          gte: sevenDaysAgo,
          lt: threeDaysAgo,
        },
        enrollments: { some: {} },
      },
      select: {
        email: true,
        fullName: true,
        telegramChatId: true,
      },
      take: 1000,
    });

    // Users inactive for 7 days
    const recovery7Days = await this.prisma.user.findMany({
      where: {
        isBlocked: false,
        lastStudyDate: {
          lt: sevenDaysAgo,
        },
        enrollments: { some: { completedAt: null } },
      },
      select: {
        email: true,
        fullName: true,
        telegramChatId: true,
      },
      take: 500,
    });

    this.logger.log(
      `Streak cron: danger=${streakDangerUsers.length}, recovery3=${recovery3Days.length}, recovery7=${recovery7Days.length}`,
    );

    // Send streak danger notifications (limit per day to avoid spam)
    for (const user of streakDangerUsers) {
      await this.notifications.notifyStreakDanger({
        email: user.email,
        fullName: user.fullName,
        streakDays: user.streakDays,
        chatId: user.telegramChatId,
      });
    }

    // 3-day recovery
    for (const user of recovery3Days) {
      await this.notifications.notifyStreakRecovery({
        email: user.email,
        fullName: user.fullName,
        daysInactive: 3,
        chatId: user.telegramChatId,
      });
    }

    // 7-day recovery (email only, not to spam Telegram too much)
    for (const user of recovery7Days) {
      await this.notifications.notifyStreakRecovery({
        email: user.email,
        fullName: user.fullName,
        daysInactive: 7,
        chatId: null,
      });
    }
  }
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}
