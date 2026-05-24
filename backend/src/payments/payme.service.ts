import {
  Injectable,
  Logger,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { PaymentStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/client';

// Payme error codes
const ERRORS = {
  PARSE_ERROR:           { code: -32700, message: { uz: "Noto'g'ri JSON" } },
  METHOD_NOT_FOUND:      { code: -32601, message: { uz: "Metod topilmadi" } },
  INVALID_PARAMS:        { code: -32600, message: { uz: "Noto'g'ri parametrlar" } },
  INTERNAL_ERROR:        { code: -32603, message: { uz: "Ichki xato" } },
  TRANSACTION_NOT_FOUND: { code: -31003, message: { uz: "Tranzaksiya topilmadi" } },
  INVALID_AMOUNT:        { code: -31001, message: { uz: "Summa noto'g'ri" } },
  INVALID_ACCOUNT:       { code: -31050, message: { uz: "Hisob topilmadi" } },
  ORDER_CANT_PAY:        { code: -31008, message: { uz: "To'lov amalga oshirib bo'lmaydi" } },
  ALREADY_PAID:          { code: -31099, message: { uz: "Allaqachon to'langan" } },
  CANCEL_DENIED:         { code: -31007, message: { uz: "Bekor qilib bo'lmaydi" } },
};

type PaymeMethod =
  | 'CheckPerformTransaction'
  | 'CreateTransaction'
  | 'PerformTransaction'
  | 'CancelTransaction'
  | 'CheckTransaction'
  | 'GetStatement';

interface PaymeRequest {
  method: PaymeMethod;
  params: Record<string, unknown>;
  id: number | string;
}

@Injectable()
export class PaymeService {
  private readonly logger = new Logger(PaymeService.name);
  private readonly merchantId: string;
  private readonly secretKey: string;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.merchantId = config.get('PAYME_MERCHANT_ID', '');
    this.secretKey = config.get('PAYME_SECRET_KEY', '');
  }

  // ─── Auth ─────────────────────────────────────────────────────────────────

  verifyAuth(authHeader: string | undefined): void {
    if (!authHeader?.startsWith('Basic ')) throw new UnauthorizedException();
    const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8');
    // format: "Paycom:<SECRET_KEY>" or "<MERCHANT_ID>:<SECRET_KEY>"
    const [, key] = decoded.split(':');
    const a = Buffer.from(key ?? '');
    const b = Buffer.from(this.secretKey);
    const valid = a.length === b.length && timingSafeEqual(a, b);
    if (!valid) throw new UnauthorizedException('Invalid Payme credentials');
  }

  // ─── RPC Dispatcher ───────────────────────────────────────────────────────

  async handle(body: PaymeRequest, authHeader: string | undefined) {
    try {
      this.verifyAuth(authHeader);
    } catch {
      // Payme protocol: auth failures must return HTTP 200 with error code -32504
      return this.rpcError(body?.id, { code: -32504, message: { uz: 'Imtiyozlar yetarli emas', ru: 'Недостаточно привилегий', en: 'Insufficient privilege' } });
    }
    const { method, params, id } = body;

    try {
      switch (method) {
        case 'CheckPerformTransaction': return this.checkPerformTransaction(params, id);
        case 'CreateTransaction':       return this.createTransaction(params, id);
        case 'PerformTransaction':      return this.performTransaction(params, id);
        case 'CancelTransaction':       return this.cancelTransaction(params, id);
        case 'CheckTransaction':        return this.checkTransaction(params, id);
        case 'GetStatement':            return this.getStatement(params, id);
        default:
          return this.rpcError(id, ERRORS.METHOD_NOT_FOUND);
      }
    } catch (err) {
      this.logger.error(`Payme ${method} error`, err);
      return this.rpcError(id, ERRORS.INTERNAL_ERROR);
    }
  }

  // ─── CheckPerformTransaction ──────────────────────────────────────────────
  // Payme asks: "Can I pay for this order?"

  private async checkPerformTransaction(params: Record<string, unknown>, id: unknown) {
    const { account, amount } = params as { account: { order_id: string }; amount: number };
    const paymentId = account?.order_id;

    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) return this.rpcError(id, ERRORS.INVALID_ACCOUNT);

    // Amount in tiyins (1 UZS = 100 tiyins)
    const expectedTiyins = Number(payment.amount) * 100;
    if (Math.abs(amount - expectedTiyins) > 1) return this.rpcError(id, ERRORS.INVALID_AMOUNT);

    if (payment.status === PaymentStatus.PAID) return this.rpcError(id, ERRORS.ALREADY_PAID);
    if (payment.status === PaymentStatus.CANCELLED) return this.rpcError(id, ERRORS.ORDER_CANT_PAY);

    return this.rpcResult(id, { allow: true });
  }

  // ─── CreateTransaction ────────────────────────────────────────────────────

  private async createTransaction(params: Record<string, unknown>, id: unknown) {
    const { id: providerTxId, account, amount, time } = params as {
      id: string;
      account: { order_id: string };
      amount: number;
      time: number;
    };
    const paymentId = account?.order_id;

    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) return this.rpcError(id, ERRORS.INVALID_ACCOUNT);

    const expectedTiyins = Number(payment.amount) * 100;
    if (Math.abs(amount - expectedTiyins) > 1) return this.rpcError(id, ERRORS.INVALID_AMOUNT);

    // Check if this providerTransactionId already exists
    const existing = await this.prisma.payment.findUnique({
      where: { providerTransactionId: providerTxId },
    });

    if (existing) {
      if (existing.id !== paymentId) return this.rpcError(id, ERRORS.INVALID_ACCOUNT);
      if (existing.status === PaymentStatus.PAID) return this.rpcError(id, ERRORS.ALREADY_PAID);
      if (existing.status === PaymentStatus.CANCELLED) return this.rpcError(id, ERRORS.ORDER_CANT_PAY);
      return this.rpcResult(id, {
        create_time: existing.createdAt.getTime(),
        transaction: existing.id,
        state: 1,
      });
    }

    if (payment.status !== PaymentStatus.PENDING) return this.rpcError(id, ERRORS.ORDER_CANT_PAY);

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: { providerTransactionId: providerTxId },
    });

    return this.rpcResult(id, {
      create_time: new Date(time).getTime(),
      transaction: updated.id,
      state: 1,
    });
  }

  // ─── PerformTransaction ───────────────────────────────────────────────────

  private async performTransaction(params: Record<string, unknown>, id: unknown) {
    const { id: providerTxId } = params as { id: string };

    const payment = await this.prisma.payment.findUnique({
      where: { providerTransactionId: providerTxId },
    });
    if (!payment) return this.rpcError(id, ERRORS.TRANSACTION_NOT_FOUND);

    if (payment.status === PaymentStatus.PAID) {
      return this.rpcResult(id, {
        transaction: payment.id,
        perform_time: payment.paidAt?.getTime() ?? Date.now(),
        state: 2,
      });
    }

    if (payment.status !== PaymentStatus.PENDING) return this.rpcError(id, ERRORS.ORDER_CANT_PAY);

    const now = new Date();

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.PAID, paidAt: now },
      });

      // Create enrollment if not exists
      const exists = await tx.enrollment.findUnique({
        where: { userId_courseId: { userId: payment.userId, courseId: payment.courseId } },
      });
      if (!exists) {
        const enrollment = await tx.enrollment.create({
          data: {
            userId: payment.userId,
            courseId: payment.courseId,
            paymentId: payment.id,
          },
        });
        // increment studentsCount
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

    return this.rpcResult(id, {
      transaction: payment.id,
      perform_time: now.getTime(),
      state: 2,
    });
  }

  // ─── CancelTransaction ────────────────────────────────────────────────────

  private async cancelTransaction(params: Record<string, unknown>, id: unknown) {
    const { id: providerTxId, reason } = params as { id: string; reason: number };

    const payment = await this.prisma.payment.findUnique({
      where: { providerTransactionId: providerTxId },
    });
    if (!payment) return this.rpcError(id, ERRORS.TRANSACTION_NOT_FOUND);

    if (payment.status === PaymentStatus.PAID) {
      // Already performed — cannot cancel
      return this.rpcError(id, ERRORS.CANCEL_DENIED);
    }

    if (payment.status === PaymentStatus.CANCELLED) {
      return this.rpcResult(id, {
        transaction: payment.id,
        cancel_time: payment.paidAt?.getTime() ?? payment.createdAt.getTime(),
        state: -1,
      });
    }

    const now = new Date();
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.CANCELLED },
    });

    return this.rpcResult(id, {
      transaction: payment.id,
      cancel_time: now.getTime(),
      state: -1,
    });
  }

  // ─── CheckTransaction ─────────────────────────────────────────────────────

  private async checkTransaction(params: Record<string, unknown>, id: unknown) {
    const { id: providerTxId } = params as { id: string };

    const payment = await this.prisma.payment.findUnique({
      where: { providerTransactionId: providerTxId },
    });
    if (!payment) return this.rpcError(id, ERRORS.TRANSACTION_NOT_FOUND);

    const stateMap: Record<PaymentStatus, number> = {
      PENDING: 1,
      PAID: 2,
      CANCELLED: -1,
      FAILED: -1,
      REFUNDED: -2,
    };

    return this.rpcResult(id, {
      create_time: payment.createdAt.getTime(),
      perform_time: payment.paidAt?.getTime() ?? 0,
      cancel_time: payment.status === PaymentStatus.CANCELLED ? payment.createdAt.getTime() : 0,
      transaction: payment.id,
      state: stateMap[payment.status],
      reason: null,
    });
  }

  // ─── GetStatement ─────────────────────────────────────────────────────────

  private async getStatement(params: Record<string, unknown>, id: unknown) {
    const { from, to } = params as { from: number; to: number };

    const payments = await this.prisma.payment.findMany({
      where: {
        provider: 'PAYME',
        status: PaymentStatus.PAID,
        paidAt: {
          gte: new Date(from),
          lte: new Date(to),
        },
      },
    });

    const transactions = payments.map((p) => ({
      id: p.providerTransactionId,
      time: p.createdAt.getTime(),
      amount: Number(p.amount) * 100,
      account: { order_id: p.id },
      create_time: p.createdAt.getTime(),
      perform_time: p.paidAt?.getTime() ?? 0,
      cancel_time: 0,
      transaction: p.id,
      state: p.status === PaymentStatus.PAID ? 2 : p.status === PaymentStatus.CANCELLED ? -1 : 1,
      reason: null,
    }));

    return this.rpcResult(id, { transactions });
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  private rpcResult(id: unknown, result: unknown) {
    return { jsonrpc: '2.0', id, result };
  }

  private rpcError(id: unknown, error: { code: number; message: unknown }) {
    return { jsonrpc: '2.0', id, error };
  }

  // ─── Initiate Payment (called before redirecting to Payme) ────────────────

  async initiatePayme(userId: string, courseId: string) {
    const course = await this.prisma.course.findUniqueOrThrow({ where: { id: courseId } });

    const existing = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) throw new BadRequestException('Already enrolled');

    const amount = course.discountPrice ?? course.price;
    const instructorAmount = new Decimal(amount).mul(0.6);
    const platformAmount = new Decimal(amount).mul(0.4);

    const payment = await this.prisma.payment.create({
      data: {
        userId,
        courseId,
        amount,
        instructorAmount,
        platformAmount,
        provider: 'PAYME',
        providerTransactionId: `payme_pending_${Date.now()}`,
        status: 'PENDING',
      },
    });

    // Payme checkout URL: https://checkout.paycom.uz/<base64(m=MERCHANT_ID;ac.order_id=PAYMENT_ID;a=AMOUNT_TIYINS;l=uz)>
    const params = `m=${this.merchantId};ac.order_id=${payment.id};a=${Number(amount) * 100};l=uz`;
    const checkoutUrl = `https://checkout.paycom.uz/${Buffer.from(params).toString('base64')}`;

    return { paymentId: payment.id, checkoutUrl };
  }
}
