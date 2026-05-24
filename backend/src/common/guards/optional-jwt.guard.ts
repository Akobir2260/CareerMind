import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Token bo'lsa validate qiladi, bo'lmasa ham o'tkazadi (req.user = undefined)
@Injectable()
export class OptionalJwtGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  handleRequest<T>(_err: unknown, user: T): T {
    return user; // Xato bo'lsa ham throw qilmaydi
  }
}
