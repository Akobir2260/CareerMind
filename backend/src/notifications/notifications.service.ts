import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { ConfigService } from '@nestjs/config';
import type { Queue } from 'bull';
import * as nodemailer from 'nodemailer';

export interface EmailJobData {
  type: 'otp' | 'welcome' | 'reset-password' | 'enrollment' | 'certificate' | 'streak-warning' | 'streak-recovery';
  to: string;
  payload: Record<string, unknown>;
}

export interface TelegramJobData {
  type:
    | 'enrollment'
    | 'certificate'
    | 'streak-warning'
    | 'streak-recovery'
    | 'badge-earned'
    | 'otp'
    | 'welcome'
    | 'new-user-registered';
  chatId: number;
  payload: Record<string, unknown>;
}

@Injectable()
export class NotificationsService {
  readonly logger = new Logger(NotificationsService.name);
  readonly transporter: nodemailer.Transporter;
  private readonly from: string;

  constructor(
    private config: ConfigService,
    @InjectQueue('email-send') private emailQueue: Queue<EmailJobData>,
    @InjectQueue('telegram-notify') private telegramQueue: Queue<TelegramJobData>,
  ) {
    this.from = config.get('SMTP_FROM', 'CareerMind <noreply@careermind.uz>');
    this.transporter = nodemailer.createTransport({
      host: config.get('SMTP_HOST', 'smtp.gmail.com'),
      port: config.get<number>('SMTP_PORT', 587),
      secure: false,
      auth: { user: config.get('SMTP_USER'), pass: config.get('SMTP_PASS') },
    });
  }

  // ─── Auth notifications ───────────────────────────────────────────────────

  async sendOtp(to: string, fullName: string, otp: string) {
    await this.enqueueEmail({ type: 'otp', to, payload: { fullName, otp } });
  }

  // Telegram orqali OTP yuborish (bot handler tomonidan chaqiriladi)
  async sendOtpViaTelegram(chatId: number, otp: string) {
    await this.enqueueTelegram({ type: 'otp', chatId, payload: { otp } });
  }

  async sendPasswordReset(to: string, fullName: string, resetUrl: string) {
    await this.enqueueEmail({ type: 'reset-password', to, payload: { fullName, resetUrl } });
  }

  async sendWelcome(to: string, fullName: string, telegramChatId?: bigint | null) {
    await this.enqueueEmail({ type: 'welcome', to, payload: { fullName } });
    if (telegramChatId) {
      await this.enqueueTelegram({
        type: 'welcome',
        chatId: Number(telegramChatId),
        payload: { fullName },
      });
    }
  }

  // Admin notification: yangi foydalanuvchi ro'yxatdan o'tganda
  async notifyAdminNewUser(opts: { fullName: string; email: string; source: string }) {
    const adminChatId = this.config.get<string>('ADMIN_TELEGRAM_CHAT_ID');
    if (!adminChatId) return;
    await this.enqueueTelegram({
      type: 'new-user-registered',
      chatId: Number(adminChatId),
      payload: { fullName: opts.fullName, email: opts.email, source: opts.source },
    });
  }

  // ─── Event notifications ──────────────────────────────────────────────────

  async notifyEnrollment(opts: {
    email: string; fullName: string; courseTitle: string; chatId?: bigint | null;
  }) {
    await this.enqueueEmail({
      type: 'enrollment',
      to: opts.email,
      payload: { fullName: opts.fullName, courseTitle: opts.courseTitle },
    });
    if (opts.chatId) {
      await this.enqueueTelegram({
        type: 'enrollment',
        chatId: Number(opts.chatId),
        payload: { courseTitle: opts.courseTitle },
      });
    }
  }

  async notifyCertificate(opts: {
    email: string; fullName: string; courseTitle: string;
    certificateUrl: string; chatId?: bigint | null;
  }) {
    await this.enqueueEmail({
      type: 'certificate',
      to: opts.email,
      payload: { fullName: opts.fullName, courseTitle: opts.courseTitle, certificateUrl: opts.certificateUrl },
    });
    if (opts.chatId) {
      await this.enqueueTelegram({
        type: 'certificate',
        chatId: Number(opts.chatId),
        payload: { courseTitle: opts.courseTitle, certificateUrl: opts.certificateUrl },
      });
    }
  }

  async notifyStreakDanger(opts: {
    email: string; fullName: string; streakDays: number; chatId?: bigint | null;
  }) {
    await this.enqueueEmail({
      type: 'streak-warning',
      to: opts.email,
      payload: { fullName: opts.fullName, streakDays: opts.streakDays },
    });
    if (opts.chatId) {
      await this.enqueueTelegram({
        type: 'streak-warning',
        chatId: Number(opts.chatId),
        payload: { streakDays: opts.streakDays },
      });
    }
  }

  async notifyStreakRecovery(opts: {
    email: string; fullName: string; daysInactive: number; chatId?: bigint | null;
  }) {
    await this.enqueueEmail({
      type: 'streak-recovery',
      to: opts.email,
      payload: { fullName: opts.fullName, daysInactive: opts.daysInactive },
    });
    if (opts.chatId) {
      await this.enqueueTelegram({
        type: 'streak-recovery',
        chatId: Number(opts.chatId),
        payload: { daysInactive: opts.daysInactive },
      });
    }
  }

  async notifyBadgeEarned(opts: { chatId: bigint; badgeName: string }) {
    await this.enqueueTelegram({
      type: 'badge-earned',
      chatId: Number(opts.chatId),
      payload: { badgeName: opts.badgeName },
    });
  }

  // ─── Internal delivery (called by EmailProcessor) ─────────────────────────

  async deliverEmail(data: EmailJobData): Promise<void> {
    const { subject, html } = this.renderEmail(data);
    try {
      await this.transporter.sendMail({ from: this.from, to: data.to, subject, html });
      this.logger.debug(`Email [${data.type}] → ${data.to}`);
    } catch (err) {
      this.logger.error(`Email failed [${data.type}] → ${data.to}`, err);
      throw err;
    }
  }

  // ─── Email templates ──────────────────────────────────────────────────────

  private renderEmail(data: EmailJobData): { subject: string; html: string } {
    const p = data.payload;
    const base = this.config.get('FRONTEND_URL', 'https://careermind.uz');

    const wrap = (body: string) =>
      `<div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px;background:#fff;border-radius:16px;">${body}</div>`;
    const btn = (href: string, label: string, bg = '#6C2BD9') =>
      `<a href="${href}" style="display:block;background:${bg};color:#fff;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:600;text-align:center;margin-top:16px;">${label}</a>`;

    switch (data.type) {
      case 'otp':
        return {
          subject: `CareerMind — Tasdiqlash kodi: ${p.otp}`,
          html: wrap(`
            <h2 style="color:#6C2BD9;">Salom, ${p.fullName}!</h2>
            <p style="color:#6B7280;">Emailingizni tasdiqlash kodi:</p>
            <div style="background:#F3F0FF;border-radius:12px;padding:24px;text-align:center;margin:24px 0;">
              <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#6C2BD9;">${p.otp}</span>
            </div>
            <p style="color:#9CA3AF;font-size:14px;">Kod <strong>10 daqiqa</strong> amal qiladi.</p>`),
        };

      case 'welcome':
        return {
          subject: "CareerMind ga xush kelibsiz!",
          html: wrap(`
            <div style="background:linear-gradient(135deg,#6C2BD9,#2563EB);padding:20px;border-radius:12px;text-align:center;margin-bottom:24px;">
              <h1 style="color:#fff;margin:0;">CareerMind</h1>
            </div>
            <h2 style="color:#1A1A2E;">Salom, ${p.fullName}!</h2>
            <p style="color:#6B7280;">AI yordamchisi bilan til o'rganing!</p>
            ${btn(`${base}/courses`, "Kurslarni ko'rish")}`),
        };

      case 'reset-password':
        return {
          subject: 'CareerMind — Parolni tiklash',
          html: wrap(`
            <h2 style="color:#6C2BD9;">Salom, ${p.fullName}!</h2>
            <p style="color:#6B7280;">Parolni tiklash uchun:</p>
            ${btn(p.resetUrl as string, 'Parolni tiklash')}
            <p style="color:#9CA3AF;font-size:14px;margin-top:16px;">Havola <strong>10 daqiqa</strong> amal qiladi.</p>`),
        };

      case 'enrollment':
        return {
          subject: `CareerMind — "${p.courseTitle}" kursiga yozildingiz`,
          html: wrap(`
            <div style="text-align:center;font-size:56px;margin-bottom:16px;">🎉</div>
            <h2 style="color:#1A1A2E;text-align:center;">Tabriklaymiz, ${p.fullName}!</h2>
            <p style="color:#6B7280;text-align:center;"><strong style="color:#6C2BD9;">"${p.courseTitle}"</strong> kursiga yozildingiz.</p>
            ${btn(`${base}/my-courses`, "O'qishni boshlash")}`),
        };

      case 'certificate':
        return {
          subject: `🏆 Sertifikat: "${p.courseTitle}"`,
          html: wrap(`
            <div style="background:linear-gradient(135deg,#6C2BD9,#F59E0B);padding:24px;border-radius:12px;text-align:center;margin-bottom:24px;">
              <div style="font-size:48px;">🏆</div>
              <h2 style="color:#fff;margin:8px 0 0;">Sertifikat tayyor!</h2>
            </div>
            <p style="color:#6B7280;"><strong>"${p.courseTitle}"</strong> kursini yakunladingiz!</p>
            ${btn(p.certificateUrl as string, 'Sertifikatni yuklab olish')}`),
        };

      case 'streak-warning':
        return {
          subject: `🔥 ${p.streakDays} kunlik streak xavf ostida!`,
          html: wrap(`
            <div style="text-align:center;font-size:64px;margin-bottom:8px;">🔥</div>
            <h2 style="color:#F59E0B;text-align:center;">${p.streakDays} kunlik streak!</h2>
            <p style="color:#6B7280;text-align:center;">Salom, <strong>${p.fullName}</strong>! Bugun hali o'qimadingiz.</p>
            ${btn(`${base}/my-courses`, 'Davom etish ▶', '#F59E0B')}`),
        };

      case 'streak-recovery':
        return {
          subject: `📚 ${p.daysInactive} kun o'qimadingiz`,
          html: wrap(`
            <div style="text-align:center;font-size:64px;margin-bottom:8px;">📚</div>
            <h2 style="color:#6C2BD9;text-align:center;">Siz eslab qolindingiz!</h2>
            <p style="color:#6B7280;text-align:center;">Salom, <strong>${p.fullName}</strong>! ${p.daysInactive} kundan beri kurslaringiz sizni kutmoqda.</p>
            ${btn(`${base}/my-courses`, 'Kursga qaytish')}`),
        };

      default:
        return { subject: 'CareerMind xabarnoma', html: wrap('<p>CareerMind</p>') };
    }
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private async enqueueEmail(data: EmailJobData) {
    await this.emailQueue.add(data, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 10000 },
      removeOnComplete: true,
    });
  }

  private async enqueueTelegram(data: TelegramJobData) {
    await this.telegramQueue.add(data, {
      attempts: 3,
      backoff: { type: 'fixed', delay: 5000 },
      removeOnComplete: true,
    });
  }
}
