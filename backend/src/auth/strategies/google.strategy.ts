import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { RedisService } from '../../redis/redis.service';

// Redis-backed state store — CSRF himoya uchun session siz ishlaydi
class RedisStateStore {
  constructor(private readonly redis: RedisService) {}

  store(_req: unknown, callback: (err: Error | null, state: string) => void): void {
    const state = randomBytes(16).toString('hex');
    this.redis
      .setOAuthState(state)
      .then(() => callback(null, state))
      .catch((err) => callback(err as Error, ''));
  }

  verify(_req: unknown, state: string, callback: (err: Error | null, ok: boolean) => void): void {
    this.redis
      .consumeOAuthState(state)
      .then((ok) => callback(null, ok))
      .catch((err) => callback(err as Error, false));
  }
}

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: ConfigService, redis: RedisService) {
    super({
      clientID: config.get<string>('GOOGLE_CLIENT_ID') || 'placeholder',
      clientSecret: config.get<string>('GOOGLE_CLIENT_SECRET') || 'placeholder',
      callbackURL: config.get<string>('GOOGLE_CALLBACK_URL') || 'http://localhost:3001/api/auth/oauth/google/callback',
      scope: ['email', 'profile'],
      store: new RedisStateStore(redis),
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: {
      id: string;
      emails: { value: string }[];
      displayName: string;
      photos: { value: string }[];
    },
    done: VerifyCallback,
  ) {
    const user = {
      oauthId: profile.id,
      email: profile.emails[0].value,
      fullName: profile.displayName,
      avatarUrl: profile.photos?.[0]?.value,
      oauthProvider: 'google',
    };
    done(null, user);
  }
}
