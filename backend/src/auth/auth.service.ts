import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

const TooManyRequestsException = (msg: string) =>
  new HttpException(msg, HttpStatus.TOO_MANY_REQUESTS);
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { NotificationsService } from '../notifications/notifications.service';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private config: ConfigService,
    private redis: RedisService,
    private notifications: NotificationsService,
  ) {}

  // ─── Register ─────────────────────────────────────────────────────────────

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException("Bu email allaqachon ro'yxatdan o'tgan");

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        fullName: dto.fullName,
        passwordHash,
        ...(dto.phoneNumber && { phoneNumber: dto.phoneNumber }),
      },
      select: { id: true, email: true, fullName: true },
    });

    const otp = this.generateOtp();
    await this.redis.setOtp(user.email, otp);

    // Telegram orqali tasdiqlash so'ralgan bo'lsa — emailni o'tkazib yubor
    let telegramBotUrl: string | undefined;
    if (dto.phoneNumber) {
      await this.redis.setPhoneOtp(dto.phoneNumber, otp, user.email);
      const botUsername = this.config.get('TELEGRAM_BOT_USERNAME', '');
      if (botUsername) {
        telegramBotUrl = `https://t.me/${botUsername}?start=verify`;
      }
    } else {
      // Email yuborish — xato bo'lsa ilovani to'xtatmaymiz
      try {
        await this.notifications.sendOtp(user.email, user.fullName, otp);
      } catch (err: any) {
        console.warn('[Auth] Email OTP yuborishda xato:', err?.message);
      }
    }

    // Admin xabari — xato bo'lsa o'tkazib yuboramiz
    this.notifications.notifyAdminNewUser({
      fullName: user.fullName,
      email: user.email,
      source: 'email',
    }).catch((err: any) => console.warn('[Auth] Admin notify xato:', err?.message));

    return {
      message: dto.phoneNumber
        ? 'Tasdiqlash kodi Telegram botga yuboriladi. Botni ishga tushiring'
        : 'Emailingizga tasdiqlash kodi yuborildi',
      ...(telegramBotUrl && { telegramBotUrl }),
    };
  }

  // ─── Verify Email ──────────────────────────────────────────────────────────

  async verifyEmail(dto: VerifyEmailDto) {
    // OTP brute-force himoya
    const attempts = await this.redis.getOtpAttempts(dto.email);
    if (attempts >= 5) {
      throw TooManyRequestsException("Juda ko'p urinish. 10 daqiqadan keyin qayta urinib ko'ring");
    }

    const storedOtp = await this.redis.getOtp(dto.email);
    if (!storedOtp) throw new BadRequestException("Kod muddati o'tgan yoki noto'g'ri");

    if (!timingSafeEqual(Buffer.from(storedOtp), Buffer.from(dto.otp))) {
      await this.redis.incrementOtpAttempts(dto.email);
      throw new BadRequestException("Noto'g'ri tasdiqlash kodi");
    }

    const user = await this.prisma.user.update({
      where: { email: dto.email },
      data: { isEmailVerified: true },
      select: { id: true, email: true, fullName: true, telegramChatId: true },
    });

    await this.redis.deleteOtp(dto.email); // also clears otp_attempts
    await this.notifications.sendWelcome(user.email, user.fullName, user.telegramChatId);

    return { message: 'Email tasdiqlandi! Endi tizimga kirishingiz mumkin' };
  }

  // ─── Resend OTP ────────────────────────────────────────────────────────────

  async resendOtp(email: string) {
    // Spam himoya: 1 daqiqada 1 marta
    const onCooldown = await this.redis.isOtpResendOnCooldown(email);
    if (onCooldown) {
      throw TooManyRequestsException("Iltimos, 1 daqiqa kuting va qayta urinib ko'ring");
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { fullName: true, isEmailVerified: true },
    });

    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');
    if (user.isEmailVerified) throw new BadRequestException('Email allaqachon tasdiqlangan');

    const otp = this.generateOtp();
    await this.redis.setOtp(email, otp);
    await this.redis.setOtpResendCooldown(email);
    try {
      await this.notifications.sendOtp(email, user.fullName, otp);
    } catch (err: any) {
      console.warn('[Auth] Resend OTP email xato:', err?.message);
    }

    return { message: 'Yangi kod yuborildi' };
  }

  // ─── Login ────────────────────────────────────────────────────────────────

  async login(dto: LoginDto) {
    const attempts = await this.redis.getLoginAttempts(dto.email);
    if (attempts >= 5) {
      throw new UnauthorizedException(
        "Akkaunt vaqtincha bloklangan. 15 daqiqadan keyin urinib ko'ring",
      );
    }

    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });

    if (!user || !user.passwordHash) {
      await this.redis.incrementLoginAttempts(dto.email);
      throw new UnauthorizedException("Email yoki parol noto'g'ri");
    }

    if (user.isBlocked) throw new UnauthorizedException('Akkaunt bloklangan');

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      await this.redis.incrementLoginAttempts(dto.email);
      throw new UnauthorizedException("Email yoki parol noto'g'ri");
    }

    if (!user.isEmailVerified) {
      throw new UnauthorizedException(
        'Emailingizni tasdiqlang. Tasdiqlash kodi emailingizga yuborildi',
      );
    }

    await this.redis.resetLoginAttempts(dto.email);
    return this.generateTokens(user.id, user.email, user.role);
  }

  // ─── Refresh ──────────────────────────────────────────────────────────────

  async refresh(refreshToken: string) {
    if (!refreshToken) throw new UnauthorizedException('Refresh token topilmadi');

    try {
      const payload = this.jwt.verify<{ sub: string; email: string; role: string }>(
        refreshToken,
        { secret: this.config.get('JWT_REFRESH_SECRET') },
      );

      // Validate user still exists and is not blocked
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, email: true, role: true, isBlocked: true },
      });
      if (!user || user.isBlocked) throw new UnauthorizedException('Token yaroqsiz');

      return this.generateTokens(user.id, user.email, user.role);
    } catch {
      throw new UnauthorizedException("Token yaroqsiz yoki muddati o'tgan");
    }
  }

  // ─── Forgot Password ──────────────────────────────────────────────────────

  async forgotPassword(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { fullName: true, isEmailVerified: true },
    });

    if (!user || !user.isEmailVerified) {
      return { message: "Agar email ro'yxatdan o'tgan bo'lsa, tiklash havolasi yuborildi" };
    }

    const token = uuidv4();
    await this.redis.setPasswordResetToken(token, dto.email);

    const resetUrl = `${this.config.get('FRONTEND_URL')}/auth/reset-password?token=${token}`;
    await this.notifications.sendPasswordReset(dto.email, user.fullName, resetUrl);

    return { message: "Agar email ro'yxatdan o'tgan bo'lsa, tiklash havolasi yuborildi" };
  }

  // ─── Reset Password ───────────────────────────────────────────────────────

  async resetPassword(dto: ResetPasswordDto) {
    const email = await this.redis.getPasswordResetToken(dto.token);
    if (!email) throw new BadRequestException("Token yaroqsiz yoki muddati o'tgan");

    const passwordHash = await bcrypt.hash(dto.password, 12);
    await this.prisma.user.update({ where: { email }, data: { passwordHash } });

    // Single-use: delete immediately after use
    await this.redis.deletePasswordResetToken(dto.token);
    return { message: 'Parol muvaffaqiyatli yangilandi' };
  }

  // ─── Google OAuth ─────────────────────────────────────────────────────────

  async handleGoogleCallback(googleUser: {
    oauthId: string;
    email: string;
    fullName: string;
    avatarUrl?: string;
  }) {
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { oauthId: googleUser.oauthId, oauthProvider: 'google' },
          { email: googleUser.email },
        ],
      },
    });

    if (!user) {
      user = await this.prisma.user.create({
        data: {
          email: googleUser.email,
          fullName: googleUser.fullName,
          avatarUrl: googleUser.avatarUrl,
          oauthProvider: 'google',
          oauthId: googleUser.oauthId,
          isEmailVerified: true,
        },
      });
      // Yangi Google foydalanuvchi — admin xabari
      await this.notifications.notifyAdminNewUser({
        fullName: user.fullName,
        email: user.email,
        source: 'Google OAuth',
      });
    } else if (!user.oauthId) {
      user = await this.prisma.user.update({
        where: { id: user.id },
        data: { oauthProvider: 'google', oauthId: googleUser.oauthId, isEmailVerified: true },
      });
    }

    if (user.isBlocked) throw new UnauthorizedException('Akkaunt bloklangan');

    // Return one-time code (stored in Redis for 30s) instead of token in URL
    const code = uuidv4();
    await this.redis.setOAuthCode(code, user.id);
    return { code, userId: user.id };
  }

  // ─── Exchange OAuth code for tokens ───────────────────────────────────────

  async exchangeOAuthCode(code: string) {
    const userId = await this.redis.consumeOAuthCode(code);
    if (!userId) throw new UnauthorizedException("OAuth kod yaroqsiz yoki muddati o'tgan");

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, isBlocked: true },
    });
    if (!user || user.isBlocked) throw new UnauthorizedException('Akkaunt topilmadi');

    return this.generateTokens(user.id, user.email, user.role);
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────

  generateTokens(userId: string, email: string, role: string) {
    const payload = { sub: userId, email, role };

    const accessToken = this.jwt.sign(payload, {
      secret: this.config.get('JWT_ACCESS_SECRET'),
      expiresIn: this.config.get('JWT_ACCESS_EXPIRES', '15m'),
    });

    const refreshToken = this.jwt.sign(payload, {
      secret: this.config.get('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get('JWT_REFRESH_EXPIRES', '30d'),
    });

    return { accessToken, refreshToken };
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
}
