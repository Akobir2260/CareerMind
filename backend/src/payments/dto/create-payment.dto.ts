import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { PaymentProvider } from '@prisma/client';

export class CreatePaymentDto {
  @IsString()
  @IsNotEmpty()
  courseId: string;

  @IsEnum(PaymentProvider)
  provider: PaymentProvider;
}
