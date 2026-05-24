import { IsEmail, IsString, MinLength, MaxLength, IsOptional, Matches } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  // Ixtiyoriy: OTP ni Telegram orqali ham olish uchun telefon raqami
  // Format: +998901234567
  @IsOptional()
  @Matches(/^\+?[1-9]\d{7,14}$/, { message: 'Telefon raqami noto\'g\'ri formatda' })
  phoneNumber?: string;
}
