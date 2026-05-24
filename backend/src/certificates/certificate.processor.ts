import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { CertificatesService } from './certificates.service';

export interface CertificateJobData {
  userId: string;
  courseId: string;
}

@Processor('certificate-generate')
export class CertificateProcessor {
  private readonly logger = new Logger(CertificateProcessor.name);

  constructor(private certificatesService: CertificatesService) {}

  @Process()
  async handle(job: Job<CertificateJobData>) {
    const { userId, courseId } = job.data;
    this.logger.log(`Generating certificate userId=${userId} courseId=${courseId}`);

    try {
      await this.certificatesService.generateAndSave(userId, courseId);
      this.logger.log(`Certificate done userId=${userId} courseId=${courseId}`);
    } catch (err) {
      this.logger.error(`Certificate failed userId=${userId} courseId=${courseId}`, err);
      throw err; // Bull will retry
    }
  }
}
