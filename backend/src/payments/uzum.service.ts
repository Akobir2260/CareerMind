import { Injectable, Logger, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/client';
import { randomUUID } from 'crypto';
import * as crypto from 'crypto';
import { timingSafeEqual } from 'crypto';

@Injectable()
export class UzumService {
  private readonly logger = new Logger(UzumService.name);
  private readonly merchantId: string;
  private readonly secretKey: string;
  private readonly serviceId: string;
  private readonly apiUrl: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.merchantId = config.get('UZUM_MERCHANT_ID', '');
    this.secretKey  = config.get('UZUM_SECRET_KEY',  '');
    this.serviceId  = config.get('UZUM_SERVICE_ID',  '');
    this.apiUrl     = config.get('UZUM_API_URL', 'https://api.merchant.uzum.uz/v1');
  }

  // ─── Signature verification ───────────────────────────────────────────────

  verifyWebhookSignature(body: string, signatureHeader: string): boolean {
    if (!this.secretKey) return false;
    const expected = crypto
      .createHmac('sha256', this.secretKey)
      .update(body)
      .digest('hex');
    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
    } catch {
      return false;
    }
  }

  // ─── Initiate — create Payment record + return Uzum checkout URL ──────────

  async initiateUzum(userId: string, courseId: string) {
    const course = await this.prisma.course.findUniqueOrThrow({ where: { id: courseId } });

    const existing = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) throw new BadRequestException('Already enrolled');

    const amount           = course.discountPrice ?? course.price;
    const instructorAmount = new Decimal(amount).mul(0.6);
    const platformAmount   = new Decimal(amount).mul(0.4);

    const payment = await this.prisma.payment.create({
      data: {
        userId,
        courseId,
        amount,
        instructorAmount,
        platformAmount,
        provider: 'UZUM',
        providerTransactionId: `uzum_pending_${randomUUID()}`,
        status: 'PENDING',
      },
    });

    const frontendUrl = this.config.get('FRONTEND_URL', 'http://localhost:3000');
    const returnUrl   = encodeURIComponent(`${frontendUrl}/payment/result?id=${payment.id}`);
    const failUrl     = encodeURIComponent(`${frontendUrl}/payment/result?id=${payment.id}&status=failed`);

    // Uzum Merchant checkout URL
    const checkoutUrl = `https://checkout.uzum.uz/merchant?merchantId=${this.merchantId}&serviceId=${this.serviceId}&amount=${Number(amount)}&orderId=${payment.id}&returnUrl=${returnUrl}&failUrl=${failUrl}`;

    return { paymentId: payment.id, checkoutUrl };
  }

  // ─── Webhook handler ──────────────────────────────────────────────────────

  async handleWebhook(body: UzumWebhookBody, rawBody: string, signatureHeader: string) {
    if (!this.verifyWebhookSignature(rawBody, signatureHeader)) {
      this.logger.warn(`Uzum webhook signature mismatch for order ${body.orderId}`);
      throw new UnauthorizedException('Invalid signature');
    }

    const payment = await this.prisma.payment.findUnique({ where: { id: body.orderId } });
    if (!payment || payment.provider !== 'UZUM') {
      return { success: false, message: 'Payment not found' };
    }

    if (body.status === 'PAID' || body.status === 'SUCCESS') {
      if (payment.status === PaymentStatus.PAID) {
        return { success: true, message: 'Already paid' };
      }

      await this.prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.PAID,
            paidAt: new Date(),
            providerTransactionId: body.transactionId ?? body.orderId,
          },
        });

        const exists = await tx.enrollment.findUnique({
          where: { userId_courseId: { userId: payment.userId, courseId: payment.courseId } },
        });
        if (!exists) {
          const enrollment = await tx.enrollment.create({
            data: { userId: payment.userId, courseId: payment.courseId, paymentId: payment.id },
          });
          await tx.course.update({
            where: { id: payment.courseId },
            data: { studentsCount: { increment: 1 } },
          });
          await tx.payment.update({
            where: { id: payment.id },
            data: { enrollment: { connect: { id: enrollment.id } } },
          });
        }
      });

      this.logger.log(`Uzum payment completed: ${payment.id}`);
    } else if (body.status === 'CANCELLED' || body.status === 'FAILED') {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.CANCELLED },
      });
    }

    return { success: true };
  }
}

export interface UzumWebhookBody {
  orderId:       string;
  transactionId?: string;
  status:        string;   // PAID | SUCCESS | CANCELLED | FAILED
  amount?:       number;
}
