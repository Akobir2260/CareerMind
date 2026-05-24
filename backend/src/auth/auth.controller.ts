import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ResendOtpDto } from './dto/resend-otp.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

interface GoogleUser {
  oauthId: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  oauthProvider: string;
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // ─── Register + Email verification ──────────────────────────────────────

  // Stricter limit: 5 registrations/min per IP
  @Post('register')
  @Throttle({ short: { limit: 3, ttl: 60000 }, global: { limit: 5, ttl: 60000 } })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ short: { limit: 10, ttl: 60000 }, global: { limit: 20, ttl: 60000 } })
  verifyEmail(@Body() dto: VerifyEmailDto) {
    return this.authService.verifyEmail(dto);
  }

  @Post('resend-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ short: { limit: 3, ttl: 60000 }, global: { limit: 5, ttl: 60000 } })
  resendOtp(@Body() dto: ResendOtpDto) {
    return this.authService.resendOtp(dto.email);
  }

  // ─── Login / Logout ──────────────────────────────────────────────────────

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ short: { limit: 5, ttl: 60000 }, global: { limit: 10, ttl: 60000 } })
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const tokens = await this.authService.login(dto);
    this.setRefreshCookie(res, tokens.refreshToken);
    return { accessToken: tokens.accessToken };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('refresh_token');
    return { message: 'Tizimdan chiqildi' };
  }

  // ─── Refresh token ───────────────────────────────────────────────────────

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle({ short: true, global: true }) // Refresh is already protected by HttpOnly cookie
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = (req.cookies as Record<string, string>)?.['refresh_token'];
    const tokens = await this.authService.refresh(token);
    this.setRefreshCookie(res, tokens.refreshToken);
    return { accessToken: tokens.accessToken };
  }

  // ─── Current user ────────────────────────────────────────────────────────

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @SkipThrottle({ short: true, global: true })
  me(@CurrentUser() user: { id: string; email: string; role: string }) {
    return user;
  }

  // ─── Password reset ──────────────────────────────────────────────────────

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ short: { limit: 3, ttl: 60000 }, global: { limit: 5, ttl: 300000 } })
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  // ─── Google OAuth ────────────────────────────────────────────────────────

  @Get('oauth/google')
  @UseGuards(AuthGuard('google'))
  @SkipThrottle({ short: true, global: true })
  googleAuth() {
    // Passport Google'ga redirect qiladi
  }

  @Get('oauth/google/callback')
  @UseGuards(AuthGuard('google'))
  @SkipThrottle({ short: true, global: true })
  async googleCallback(@Req() req: Request & { user: GoogleUser }, @Res() res: Response) {
    // Use a short-lived one-time code — never put JWT in URL
    const { code } = await this.authService.handleGoogleCallback(req.user);
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
    res.redirect(`${frontendUrl}/auth/callback?code=${code}`);
  }

  // Frontend calls this to exchange one-time code for tokens
  @Post('oauth/exchange')
  @HttpCode(HttpStatus.OK)
  async exchangeOAuthCode(
    @Body('code') code: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.exchangeOAuthCode(code);
    this.setRefreshCookie(res, tokens.refreshToken);
    return { accessToken: tokens.accessToken };
  }

  // ─── Helper ──────────────────────────────────────────────────────────────

  private setRefreshCookie(res: Response, token: string) {
    res.cookie('refresh_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }
}
