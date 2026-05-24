import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { PaymeService } from './payme.service';
import { UzumService } from './uzum.service';
import { TelegramPaymentService } from './telegram-payment.service';
@Module({
  imports: [],
  providers: [PaymentsService, PaymeService, UzumService, TelegramPaymentService],
  controllers: [PaymentsController],
  exports: [PaymentsService],
})
export class PaymentsModule {}
