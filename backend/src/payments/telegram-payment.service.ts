import { Injectable, Logger, OnModuleInit, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/client';
import { Telegraf, Markup } from 'telegraf';

@Injectable()
export class TelegramPaymentService implements OnModuleInit {
  private readonly logger = new Logger(TelegramPaymentService.name);
  private bot: Telegraf | null = null;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
    private redis: RedisService,
    private notifications: NotificationsService,
  ) {}

  onModuleInit() {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN', '');
    if (!token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN not set — Telegram payments disabled');
      return;
    }

    this.bot = new Telegraf(token);
    this.registerHandlers();
    this.bot.launch().catch((err) => this.logger.error('Bot launch error', err));
    process.once('SIGINT', () => this.bot?.stop('SIGINT'));
    process.once('SIGTERM', () => this.bot?.stop('SIGTERM'));
  }

  private registerHandlers() {
    if (!this.bot) return;

    const frontendUrl = this.config.get('FRONTEND_URL', 'https://careermind.uz');

    // ── /start — salomlashish + telefon ulash tugmasi ──────────────────────
    this.bot.command('start', async (ctx) => {
      const name = ctx.from.first_name ?? 'Foydalanuvchi';
      await ctx.reply(
        `👋 Salom, <b>${name}</b>!\n\n` +
        `<b>CareerMind</b> — AI yordamchisi bilan til o'rganish platformasi.\n\n` +
        `📱 Ro'yxatdan o'tish tasdiqlash kodini Telegram orqali olish uchun — ` +
        `quyidagi tugmani bosib telefon raqamingizni ulang:`,
        {
          parse_mode: 'HTML',
          reply_markup: Markup.keyboard([
            [Markup.button.contactRequest('📱 Telefon raqamni ulash')],
          ]).resize().oneTime().reply_markup,
        },
      );
    });

    // Approve pre-checkout automatically
    this.bot.on('pre_checkout_query', async (ctx) => {
      await ctx.answerPreCheckoutQuery(true);
    });

    // Handle all messages (contact share + successful payment)
    this.bot.on('message', async (ctx) => {
      const msg = ctx.message as any;

      // ── Telefon raqami ulandi ────────────────────────────────────────────
      if (msg.contact) {
        const contact = msg.contact;
        const phone: string = contact.phone_number;
        const chatId = ctx.from.id;

        // ChatId ni DB ga saqlash (keyingi xabarnomalar uchun)
        await this.saveUserChatId(phone, chatId).catch(() => {});

        // Pending OTP bormi?
        const pending = await this.redis.getPhoneOtp(phone);

        if (pending) {
          // OTP ni Telegram orqali yubor
          await this.notifications.sendOtpViaTelegram(chatId, pending.otp);
          await this.redis.deletePhoneOtp(phone);

          await ctx.reply(
            `✅ <b>Tasdiqlash kodi yuborildi!</b>\n\n` +
            `Yuqoridagi xabardagi kodni saytga kiriting.\n` +
            `⏳ Kod <b>10 daqiqa</b> amal qiladi.`,
            { parse_mode: 'HTML' },
          );
        } else {
          // OTP kutilmayapti — faqat chatId saqladik
          await ctx.reply(
            `✅ <b>Telefon raqamingiz saqlandi!</b>\n\n` +
            `Endi kurs xabarnomalarini Telegram orqali olasiz.\n\n` +
            `👉 <a href="${frontendUrl}/courses">Kurslarni ko'rish</a>`,
            { parse_mode: 'HTML' },
          );
        }
        return;
      }

      // ── Muvaffaqiyatli to'lov ────────────────────────────────────────────
      if (!msg.successful_payment) return;

      const sp = msg.successful_payment;
      const paymentId: string = sp.invoice_payload;

      try {
        await this.prisma.$transaction(async (tx) => {
          const payment = await tx.payment.findUnique({ where: { id: paymentId } });
          if (!payment || payment.status === PaymentStatus.PAID) return;

          const now = new Date();
          await tx.payment.update({
            where: { id: paymentId },
            data: {
              status: PaymentStatus.PAID,
              paidAt: now,
              providerTransactionId: sp.telegram_payment_charge_id,
            },
          });

          const exists = await tx.enrollment.findUnique({
            where: { userId_courseId: { userId: payment.userId, courseId: payment.courseId } },
          });
          if (!exists) {
            await tx.enrollment.create({
              data: {
                userId: payment.userId,
                courseId: payment.courseId,
                paymentId: payment.id,
              },
            });
            await tx.course.update({
              where: { id: payment.courseId },
              data: { studentsCount: { increment: 1 } },
            });
          }
        });

        await ctx.reply('✅ To\'lov muvaffaqiyatli! Kurs sahifasiga qayting.');
      } catch (err) {
        this.logger.error('successful_payment handler error', err);
      }
    });
  }

  // ─── Send invoice to user's Telegram chat ─────────────────────────────────

  async initiatePayment(userId: string, courseId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.telegramChatId) {
      throw new BadRequestException(
        'Telegram akkauntingiz ulangan emas. Avval Telegram bot orqali hisobingizni bog\'lang.',
      );
    }

    const course = await this.prisma.course.findUniqueOrThrow({ where: { id: courseId } });

    const existing = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) throw new BadRequestException('Already enrolled');

    const amount = course.discountPrice ?? course.price;
    // Telegram Stars: 1 XTR = ~1 USD; convert UZS price to Stars (rough: 1 USD ≈ 12500 UZS)
    const starsAmount = Math.max(1, Math.round(Number(amount) / 12500));

    const instructorAmount = new Decimal(amount).mul(0.6);
    const platformAmount = new Decimal(amount).mul(0.4);

    const payment = await this.prisma.payment.create({
      data: {
        userId,
        courseId,
        amount,
        instructorAmount,
        platformAmount,
        provider: 'TELEGRAM',
        providerTransactionId: `tg_pending_${Date.now()}`,
        status: 'PENDING',
      },
    });

    if (!this.bot) throw new BadRequestException('Telegram bot sozlanmagan');

    await this.bot.telegram.sendInvoice(
      Number(user.telegramChatId),
      {
        title: course.title,
        description: course.shortDescription.slice(0, 255),
        payload: payment.id,
        currency: 'XTR',
        prices: [{ label: course.title, amount: starsAmount }],
        // provider_token is empty string for Stars payments
        provider_token: '',
      },
    );

    return {
      paymentId: payment.id,
      message: 'To\'lov havolasi Telegram-ga yuborildi. Telegraf ilovasini oching.',
    };
  }

  // ─── Telefon raqami bo'yicha chatId ni DB ga saqlash ─────────────────────

  private async saveUserChatId(phone: string, chatId: number): Promise<void> {
    const user = await this.prisma.user.findFirst({
      where: { phoneNumber: phone },
    });
    if (user && !user.telegramChatId) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { telegramChatId: BigInt(chatId) },
      });
    }
  }
}
