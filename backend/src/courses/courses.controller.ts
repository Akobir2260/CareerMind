import {
  Controller, Get, Post, Put, Patch, Delete,
  Body, Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import { CoursesService } from './courses.service';
import { CreateCourseDto } from './dto/create-course.dto';
import { UpdateCourseDto } from './dto/update-course.dto';
import { CourseFilterDto } from './dto/course-filter.dto';
import { CreateModuleDto } from './dto/create-module.dto';
import { CreateLessonDto } from './dto/create-lesson.dto';
import { CreateRatingDto } from './dto/create-rating.dto';
import { CreateCommentDto } from './dto/create-comment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { OptionalJwtGuard } from '../common/guards/optional-jwt.guard';

type AuthUser = { id: string; role: Role };

@Controller('courses')
export class CoursesController {
  constructor(private coursesService: CoursesService) {}

  // ─── Static routes FIRST (before :id wildcard) ───────────────────────────

  @Get()
  @UseGuards(OptionalJwtGuard)
  @SkipThrottle({ short: true, global: true })
  findAll(@Query() filters: CourseFilterDto, @CurrentUser() user?: AuthUser) {
    return this.coursesService.findAll(filters, user?.id, user?.role);
  }

  // Categories — static segment before :id
  @Get('categories')
  @SkipThrottle({ short: true, global: true })
  getCategories() {
    return this.coursesService.getCategories();
  }

  // Lesson by ID — no course context needed, static segment "lessons"
  @Get('lessons/:lessonId')
  @UseGuards(OptionalJwtGuard)
  @SkipThrottle({ short: true, global: true })
  getLesson(@Param('lessonId') lessonId: string, @CurrentUser() user?: AuthUser) {
    return this.coursesService.getLesson(lessonId, user?.id);
  }

  // Lesson comments
  @Get('lessons/:lessonId/comments')
  @SkipThrottle({ short: true, global: true })
  getLessonComments(
    @Param('lessonId') lessonId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.coursesService.getComments(lessonId, +page, +limit);
  }

  @Post('lessons/:lessonId/comments')
  @UseGuards(JwtAuthGuard)
  addComment(
    @Param('lessonId') lessonId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.addComment(user.id, lessonId, dto);
  }

  @Delete('lessons/:lessonId/comments/:commentId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  deleteComment(
    @Param('commentId') commentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.deleteComment(user.id, commentId, user.role);
  }

  // Instructor: My Courses — static segment "instructor"
  @Get('instructor/my')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  @SkipThrottle({ short: true, global: true })
  myCourses(@CurrentUser() user: AuthUser) {
    return this.coursesService.findMyCoursesAsInstructor(user.id);
  }

  // ─── Dynamic :id routes ───────────────────────────────────────────────────

  @Get(':id')
  @UseGuards(OptionalJwtGuard)
  @SkipThrottle({ short: true, global: true })
  findOne(@Param('id') id: string, @CurrentUser() user?: AuthUser) {
    return this.coursesService.findOne(id, user?.id);
  }

  @Get(':id/enroll-check')
  @UseGuards(JwtAuthGuard)
  @SkipThrottle({ short: true, global: true })
  checkEnrollment(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.coursesService.checkEnrollment(id, user.id);
  }

  // ─── Ratings ──────────────────────────────────────────────────────────────

  @Post(':id/ratings')
  @UseGuards(JwtAuthGuard)
  addRating(
    @Param('id') courseId: string,
    @Body() dto: CreateRatingDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.addRating(user.id, courseId, dto);
  }

  @Get(':id/ratings')
  @SkipThrottle({ short: true, global: true })
  getRatings(
    @Param('id') courseId: string,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.coursesService.getRatings(courseId, +page, +limit);
  }

  // ─── Instructor: Course CRUD ──────────────────────────────────────────────

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  create(@Body() dto: CreateCourseDto, @CurrentUser() user: AuthUser) {
    return this.coursesService.create(dto, user.id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateCourseDto, @CurrentUser() user: AuthUser) {
    return this.coursesService.update(id, dto, user);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.coursesService.remove(id, user);
  }

  // ─── Modules ──────────────────────────────────────────────────────────────

  @Post(':courseId/modules')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  addModule(
    @Param('courseId') courseId: string,
    @Body() dto: CreateModuleDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.addModule(courseId, dto, user);
  }

  @Put(':courseId/modules/:moduleId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  updateModule(
    @Param('moduleId') moduleId: string,
    @Body() dto: Partial<CreateModuleDto>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateModule(moduleId, dto, user);
  }

  @Delete(':courseId/modules/:moduleId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  removeModule(@Param('moduleId') moduleId: string, @CurrentUser() user: AuthUser) {
    return this.coursesService.removeModule(moduleId, user);
  }

  @Patch(':courseId/modules/reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  reorderModules(
    @Param('courseId') courseId: string,
    @Body() body: { order: { id: string; orderIndex: number }[] },
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.reorderModules(courseId, body.order, user);
  }

  // ─── Lessons ──────────────────────────────────────────────────────────────

  @Post(':courseId/modules/:moduleId/lessons')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  addLesson(
    @Param('moduleId') moduleId: string,
    @Body() dto: CreateLessonDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.addLesson(moduleId, dto, user);
  }

  @Patch(':courseId/modules/:moduleId/lessons/reorder')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  reorderLessons(
    @Param('moduleId') moduleId: string,
    @Body() body: { order: { id: string; orderIndex: number }[] },
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.reorderLessons(moduleId, body.order, user);
  }

  @Put(':courseId/modules/:moduleId/lessons/:lessonId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  updateLesson(
    @Param('lessonId') lessonId: string,
    @Body() dto: Partial<CreateLessonDto>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.coursesService.updateLesson(lessonId, dto, user);
  }

  @Delete(':courseId/modules/:moduleId/lessons/:lessonId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  removeLesson(@Param('lessonId') lessonId: string, @CurrentUser() user: AuthUser) {
    return this.coursesService.removeLesson(lessonId, user);
  }
}
