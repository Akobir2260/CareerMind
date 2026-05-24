import {
  Controller, Get, Post, Body, Param, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { EnrollmentsService } from './enrollments.service';
import { UpdateProgressDto } from './dto/update-progress.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

type AuthUser = { id: string };

@Controller('enrollments')
export class EnrollmentsController {
  constructor(private enrollmentsService: EnrollmentsService) {}

  // ─── My enrolled courses ──────────────────────────────────────────────────

  @Get('my')
  @UseGuards(JwtAuthGuard)
  findMy(@CurrentUser() user: AuthUser) {
    return this.enrollmentsService.findMyEnrollments(user.id);
  }

  // ─── Enrollment detail (course + lesson progress) ─────────────────────────

  @Get(':courseId')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('courseId') courseId: string, @CurrentUser() user: AuthUser) {
    return this.enrollmentsService.findEnrollmentDetail(user.id, courseId);
  }

  // ─── Course progress summary ──────────────────────────────────────────────

  @Get(':courseId/progress')
  @UseGuards(JwtAuthGuard)
  progress(@Param('courseId') courseId: string, @CurrentUser() user: AuthUser) {
    return this.enrollmentsService.getCourseProgress(user.id, courseId);
  }

  // ─── Update lesson progress ───────────────────────────────────────────────
  // OptionalJwtGuard: free preview lessons don't need auth

  @Post(':courseId/lessons/:lessonId/progress')
  @HttpCode(HttpStatus.OK)
  @UseGuards(OptionalJwtGuard)
  updateProgress(
    @Param('courseId') courseId: string,
    @Param('lessonId') lessonId: string,
    @Body() dto: UpdateProgressDto,
    @CurrentUser() user?: AuthUser,
  ) {
    if (!user?.id) {
      // Anonymous user — just return without saving
      return { message: 'Login qiling progress saqlanishi uchun' };
    }
    return this.enrollmentsService.updateProgress(user.id, courseId, lessonId, dto);
  }
}
