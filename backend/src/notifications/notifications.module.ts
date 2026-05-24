import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { NotificationsService } from './notifications.service';
import { EmailProcessor } from './email.processor';
import { TelegramNotifyService } from './telegram-notify.service';
import { TelegramNotifyProcessor } from './telegram-notify.processor';
import { StreakCronService } from './streak-cron.service';

@Global()
@Module({
  imports: [
    BullModule.registerQueue(
      { name: 'email-send' },
      { name: 'telegram-notify' },
    ),
  ],
  providers: [
    NotificationsService,
    EmailProcessor,
    TelegramNotifyService,
    TelegramNotifyProcessor,
    StreakCronService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
