import {
  Controller, Get, Put, Patch, Post, Delete, Body, Param, Query,
  UseGuards, UseInterceptors, UploadedFile, HttpCode, HttpStatus,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AdminUserFilterDto } from './dto/admin-user-filter.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

type AuthUser = { id: string; role: Role };

@Controller('users')
export class UsersController {
  constructor(private usersService: UsersService) {}

  // ─── My profile ───────────────────────────────────────────────────────────

  @Get('me')
  @UseGuards(JwtAuthGuard)
  getProfile(@CurrentUser() user: AuthUser) {
    return this.usersService.getProfile(user.id);
  }

  @Put('me')
  @UseGuards(JwtAuthGuard)
  updateProfile(@Body() dto: UpdateProfileDto, @CurrentUser() user: AuthUser) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Post('me/avatar')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  uploadAvatar(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthUser,
  ) {
    return this.usersService.uploadAvatar(user.id, file);
  }

  @Patch('me/password')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  changePassword(@Body() dto: ChangePasswordDto, @CurrentUser() user: AuthUser) {
    return this.usersService.changePassword(user.id, dto);
  }

  // ─── Streak / gamification dashboard ─────────────────────────────────────

  @Get('me/streak')
  @UseGuards(JwtAuthGuard)
  getStreakDashboard(@CurrentUser() user: AuthUser) {
    return this.usersService.getStreakDashboard(user.id);
  }

  // ─── Leaderboard (public) ─────────────────────────────────────────────────

  @Get('leaderboard')
  getLeaderboard(@Query('limit') limit = '20') {
    const n = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    return this.usersService.getLeaderboard(n);
  }

  // ─── Public: instructor profile ───────────────────────────────────────────

  @Get('instructor/:id')
  getInstructorProfile(@Param('id') id: string) {
    return this.usersService.getInstructorProfile(id);
  }

  // ─── Admin ────────────────────────────────────────────────────────────────

  @Get('admin/list')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  adminListUsers(@Query() dto: AdminUserFilterDto) {
    return this.usersService.adminListUsers(dto);
  }

  @Get('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  adminGetUser(@Param('id') id: string) {
    return this.usersService.adminGetUser(id);
  }

  @Patch('admin/:id/block')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  adminBlock(@Param('id') id: string) {
    return this.usersService.adminSetBlocked(id, true);
  }

  @Patch('admin/:id/unblock')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  adminUnblock(@Param('id') id: string) {
    return this.usersService.adminSetBlocked(id, false);
  }

  @Patch('admin/:id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  adminChangeRole(
    @Param('id') id: string,
    @Body('role') role: Role,
    @CurrentUser() admin: AuthUser,
  ) {
    return this.usersService.adminChangeRole(id, role, admin.id);
  }
}
