import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { TelegramNotifyService } from './telegram-notify.service';
import { TelegramJobData } from './notifications.service';

@Processor('telegram-notify')
export class TelegramNotifyProcessor {
  constructor(private telegram: TelegramNotifyService) {}

  @Process()
  async handle(job: Job<TelegramJobData>) {
    await this.telegram.deliver(job.data);
  }
}
