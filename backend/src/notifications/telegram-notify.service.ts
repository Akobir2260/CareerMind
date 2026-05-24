import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegram } from 'telegraf';
import { TelegramJobData } from './notifications.service';

const BADGE_LABELS: Record<string, string> = {
  FIRST_LESSON:    "🎯 Birinchi dars",
  STREAK_7:        "🔥 7 kunlik streak",
  STREAK_30:       "🏆 30 kunlik streak",
  COURSE_COMPLETE: "🎓 Kurs yakunlandi",
  FAST_LEARNER:    "⚡ Tez o'quvchi",
  NIGHT_OWL:       "🦉 Tungi boyqush",
};

@Injectable()
export class TelegramNotifyService {
  private readonly logger = new Logger(TelegramNotifyService.name);
  private bot: Telegram | null = null;

  constructor(private config: ConfigService) {
    const token = config.get<string>('TELEGRAM_BOT_TOKEN', '');
    if (token) {
      this.bot = new Telegram(token);
    } else {
      this.logger.warn('TELEGRAM_BOT_TOKEN not set — Telegram notifications disabled');
    }
  }

  async deliver(data: TelegramJobData): Promise<void> {
    if (!this.bot) return;

    const text = this.renderMessage(data);
    if (!text) return;

    try {
      await this.bot.sendMessage(data.chatId, text, { parse_mode: 'HTML' });
    } catch (err: any) {
      // 403 = user blocked bot — skip silently
      if (err?.response?.error_code === 403) return;
      this.logger.error(`Telegram failed [${data.type}] chatId=${data.chatId}`, err);
      throw err;
    }
  }

  private renderMessage(data: TelegramJobData): string | null {
    const p = data.payload;
    const base = this.config.get('FRONTEND_URL', 'https://careermind.uz');

    switch (data.type) {
      case 'enrollment':
        return (
          `🎉 <b>Kursga yozildingiz!</b>\n\n` +
          `Kurs: <b>"${p.courseTitle}"</b>\n\n` +
          `O'qishni boshlash: ${base}/my-courses`
        );

      case 'certificate':
        return (
          `🏆 <b>Sertifikat tayyor!</b>\n\n` +
          `<b>"${p.courseTitle}"</b> kursini muvaffaqiyatli yakunladingiz!\n\n` +
          `Sertifikat: ${p.certificateUrl}`
        );

      case 'streak-warning':
        return (
          `🔥 <b>${p.streakDays} kunlik streak xavf ostida!</b>\n\n` +
          `Bugun hali o'qimadingiz. Seriyangizni saqlang!\n\n` +
          `Davom etish: ${base}/my-courses`
        );

      case 'streak-recovery':
        return (
          `📚 <b>${p.daysInactive} kun o'qimadingiz</b>\n\n` +
          `Kurslaringiz sizni kutmoqda. Qaytib keling!\n\n` +
          `${base}/my-courses`
        );

      case 'badge-earned':
        const label = BADGE_LABELS[p.badgeName as string] ?? String(p.badgeName);
        return (
          `🏅 <b>Yangi badge oldingiz!</b>\n\n` +
          `<b>${label}</b>\n\n` +
          `Davom eting! ${base}/me`
        );

      case 'otp':
        return (
          `🔐 <b>CareerMind — Tasdiqlash kodi</b>\n\n` +
          `Tasdiqlash kodingiz:\n` +
          `<code>${p.otp}</code>\n\n` +
          `⏳ Kod <b>10 daqiqa</b> amal qiladi.\n` +
          `Agar siz so'ramagan bo'lsangiz, e'tibor bermang.`
        );

      case 'welcome':
        return (
          `🎉 <b>CareerMind ga xush kelibsiz, ${p.fullName}!</b>\n\n` +
          `Email tasdiqlandi ✅\n\n` +
          `AI yordamchisi bilan til o'rganing va yangi bilimlar egasi bo'ling!\n\n` +
          `👉 ${base}/courses`
        );

      case 'new-user-registered':
        return (
          `👤 <b>Yangi foydalanuvchi ro'yxatdan o'tdi</b>\n\n` +
          `Ism: <b>${p.fullName}</b>\n` +
          `Email: <code>${p.email}</code>\n` +
          `Manba: <b>${p.source}</b>\n\n` +
          `🕐 ${new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent' })}`
        );

      default:
        return null;
    }
  }
}
