import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { generateCertificatePdf } from './certificate-pdf';
import { randomUUID } from 'crypto';
import type { CertificateJobData } from './certificate.processor';

@Injectable()
export class CertificatesService {
  private readonly logger = new Logger(CertificatesService.name);

  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    private config: ConfigService,
    @InjectQueue('certificate-generate') private queue: Queue<CertificateJobData>,
  ) {}

  // ─── Trigger (called when course 100% complete) ───────────────────────────

  async triggerGeneration(userId: string, courseId: string): Promise<void> {
    const existing = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) return; // already issued

    await this.queue.add(
      { userId, courseId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
      },
    );
  }

  // ─── Actual PDF generation (called by processor) ──────────────────────────

  async generateAndSave(userId: string, courseId: string): Promise<void> {
    const existing = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (existing) return;

    const [user, course] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { fullName: true } }),
      this.prisma.course.findUniqueOrThrow({ where: { id: courseId }, select: { title: true } }),
    ]);

    const shareToken = randomUUID();
    const frontendUrl = this.config.get<string>('FRONTEND_URL', 'https://careermind.uz');

    const pdfBuffer = await generateCertificatePdf({
      studentName: user.fullName,
      courseTitle: course.title,
      issuedAt: new Date(),
      shareToken,
      frontendUrl,
    });

    const pdfUrl = await this.storage.upload({
      folder: `certificates/${userId}`,
      filename: `${courseId}.pdf`,
      buffer: pdfBuffer,
      mimeType: 'application/pdf',
    });

    await this.prisma.certificate.create({
      data: {
        userId,
        courseId,
        pdfUrl,
        shareToken,
      },
    });
  }

  // ─── My certificates ──────────────────────────────────────────────────────

  async findMy(userId: string) {
    return this.prisma.certificate.findMany({
      where: { userId },
      orderBy: { issuedAt: 'desc' },
      include: {
        course: {
          select: { id: true, title: true, thumbnailUrl: true, instructor: { select: { fullName: true } } },
        },
      },
    });
  }

  // ─── Single certificate ───────────────────────────────────────────────────

  async findOne(id: string, userId: string) {
    const cert = await this.prisma.certificate.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true } },
        course: { select: { id: true, title: true, thumbnailUrl: true } },
      },
    });
    if (!cert || cert.userId !== userId) throw new NotFoundException('Sertifikat topilmadi');
    return cert;
  }

  // ─── Public verify by shareToken ─────────────────────────────────────────

  async verify(shareToken: string) {
    const cert = await this.prisma.certificate.findUnique({
      where: { shareToken },
      include: {
        user: { select: { fullName: true } },
        course: { select: { id: true, title: true } },
      },
    });
    if (!cert) throw new NotFoundException('Sertifikat topilmadi yoki haqiqiy emas');
    return {
      valid: true,
      studentName: cert.user.fullName,
      courseTitle: cert.course.title,
      issuedAt: cert.issuedAt,
      shareToken: cert.shareToken,
    };
  }
}
