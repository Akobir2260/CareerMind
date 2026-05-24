import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PaymeService } from './payme.service';
import { UzumService } from './uzum.service';
import { TelegramPaymentService } from './telegram-payment.service';
import { PaymentProvider } from '@prisma/client';
import { CreatePaymentDto } from './dto/create-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private payme: PaymeService,
    private uzum: UzumService,
    private telegram: TelegramPaymentService,
  ) {}

  async initiate(userId: string, dto: CreatePaymentDto) {
    if (dto.provider === PaymentProvider.UZUM) {
      return this.uzum.initiateUzum(userId, dto.courseId);
    }
    if (dto.provider === PaymentProvider.PAYME) {
      return this.payme.initiatePayme(userId, dto.courseId);
    }
    return this.telegram.initiatePayment(userId, dto.courseId);
  }

  async getHistory(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: { course: { select: { id: true, title: true, thumbnailUrl: true } } },
      }),
      this.prisma.payment.count({ where: { userId } }),
    ]);
    return { items, total, page, limit };
  }

  async getOne(paymentId: string, userId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { course: { select: { id: true, title: true, thumbnailUrl: true } } },
    });
    if (!payment || payment.userId !== userId) throw new NotFoundException('Payment not found');
    return payment;
  }

  async adminList(page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where = status ? { status: status as any } : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          course: { select: { id: true, title: true } },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);
    return { items, total, page, limit };
  }
}
