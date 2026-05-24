import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { NotificationsService, EmailJobData } from './notifications.service';

@Processor('email-send')
export class EmailProcessor {
  constructor(private notifications: NotificationsService) {}

  @Process()
  async handle(job: Job<EmailJobData>) {
    await this.notifications.deliverEmail(job.data);
  }
}
