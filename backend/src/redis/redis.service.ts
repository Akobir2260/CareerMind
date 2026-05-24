import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    this.client = new Redis(this.config.get<string>('REDIS_URL') ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 200, 3000),
      lazyConnect: false,
    });
    this.client.on('error', (err) => console.error('[Redis] connection error:', err.message));
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  // ─── OTP — 10 daqiqa ─────────────────────────────────────────────────────

  async setOtp(email: string, otp: string): Promise<void> {
    await this.client.setex(`otp:${email}`, 600, otp);
  }

  async getOtp(email: string): Promise<string | null> {
    return this.client.get(`otp:${email}`);
  }

  async deleteOtp(email: string): Promise<void> {
    await this.client.del(`otp:${email}`);
    await this.client.del(`otp_attempts:${email}`);
  }

  // OTP brute-force: 5 urinish → 10 daqiqa blok
  async incrementOtpAttempts(email: string): Promise<number> {
    const key = `otp_attempts:${email}`;
    const count = await this.client.incr(key);
    if (count === 1) await this.client.expire(key, 600);
    return count;
  }

  async getOtpAttempts(email: string): Promise<number> {
    const val = await this.client.get(`otp_attempts:${email}`);
    return val ? parseInt(val) : 0;
  }

  // OTP resend throttle: 1 daqiqada 1 marta
  async setOtpResendCooldown(email: string): Promise<void> {
    await this.client.setex(`otp_resend:${email}`, 60, '1');
  }

  async isOtpResendOnCooldown(email: string): Promise<boolean> {
    return (await this.client.exists(`otp_resend:${email}`)) === 1;
  }

  // ─── OAuth one-time code (30 soniya) ────────────────────────────────────

  async setOAuthCode(code: string, userId: string): Promise<void> {
    await this.client.setex(`oauth_code:${code}`, 30, userId);
  }

  async consumeOAuthCode(code: string): Promise<string | null> {
    const userId = await this.client.get(`oauth_code:${code}`);
    if (userId) await this.client.del(`oauth_code:${code}`);
    return userId;
  }

  // ─── Parol tiklash tokeni — 10 daqiqa ───────────────────────────────────

  async setPasswordResetToken(token: string, email: string): Promise<void> {
    await this.client.setex(`pwd_reset:${token}`, 600, email);
  }

  async getPasswordResetToken(token: string): Promise<string | null> {
    return this.client.get(`pwd_reset:${token}`);
  }

  async deletePasswordResetToken(token: string): Promise<void> {
    await this.client.del(`pwd_reset:${token}`);
  }

  // ─── Login brute-force — 5 urinish, 15 daqiqa blok ──────────────────────

  async incrementLoginAttempts(email: string): Promise<number> {
    const key = `login_attempts:${email}`;
    const count = await this.client.incr(key);
    if (count === 1) await this.client.expire(key, 900);
    return count;
  }

  async getLoginAttempts(email: string): Promise<number> {
    const val = await this.client.get(`login_attempts:${email}`);
    return val ? parseInt(val) : 0;
  }

  async resetLoginAttempts(email: string): Promise<void> {
    await this.client.del(`login_attempts:${email}`);
  }

  // ─── Telefon OTP — Telegram bot orqali yuborish uchun ───────────────────

  async setPhoneOtp(phone: string, otp: string, email: string): Promise<void> {
    // Kalit: +998901234567 → normalizatsiya (faqat raqamlar)
    const key = `phone_otp:${phone.replace(/\D/g, '')}`;
    await this.client.setex(key, 600, JSON.stringify({ otp, email }));
  }

  async getPhoneOtp(phone: string): Promise<{ otp: string; email: string } | null> {
    const key = `phone_otp:${phone.replace(/\D/g, '')}`;
    const val = await this.client.get(key);
    return val ? (JSON.parse(val) as { otp: string; email: string }) : null;
  }

  async deletePhoneOtp(phone: string): Promise<void> {
    await this.client.del(`phone_otp:${phone.replace(/\D/g, '')}`);
  }

  // ─── Generic cache ───────────────────────────────────────────────────────

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.setex(key, ttlSeconds, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  // ─── OAuth CSRF state — 5 daqiqa ────────────────────────────────────────

  async setOAuthState(state: string): Promise<void> {
    await this.client.setex(`oauth_state:${state}`, 300, '1');
  }

  async consumeOAuthState(state: string): Promise<boolean> {
    const val = await this.client.get(`oauth_state:${state}`);
    if (val) await this.client.del(`oauth_state:${state}`);
    return val === '1';
  }
}
