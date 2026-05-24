import {
  Controller, Post, Get, Body, Param, Query,
  UseGuards, HttpCode, HttpStatus, Headers, Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { SkipThrottle } from '@nestjs/throttler';
import { Role } from '@prisma/client';
import { PaymentsService } from './payments.service';
import { PaymeService } from './payme.service';
import { UzumService } from './uzum.service';
import type { UzumWebhookBody } from './uzum.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';

type AuthUser = { id: string; role: Role };

@Controller('payments')
export class PaymentsController {
  constructor(
    private paymentsService: PaymentsService,
    private paymeService: PaymeService,
    private uzumService: UzumService,
  ) {}

  // ─── Initiate payment ─────────────────────────────────────────────────────

  @Post('initiate')
  @UseGuards(JwtAuthGuard)
  initiate(@Body() dto: CreatePaymentDto, @CurrentUser() user: AuthUser) {
    return this.paymentsService.initiate(user.id, dto);
  }

  // ─── Uzum webhook ─────────────────────────────────────────────────────────
  // Rate limiting skipped: Uzum server calls this, not end-users.

  @Post('uzum/webhook')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle({ short: true, global: true })
  uzumWebhook(
    @Body() body: UzumWebhookBody,
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-uzum-signature') signature: string | undefined,
  ) {
    const rawBody = req.rawBody?.toString() ?? JSON.stringify(body);
    return this.uzumService.handleWebhook(body, rawBody, signature ?? '');
  }

  // ─── Payme webhook (RPC) ──────────────────────────────────────────────────
  // Rate limiting skipped: Payme server calls this, not end-users.

  @Post('payme/webhook')
  @HttpCode(HttpStatus.OK)
  @SkipThrottle({ short: true, global: true })
  async paymeWebhook(
    @Body() body: any,
    @Headers('authorization') auth: string | undefined,
  ) {
    return this.paymeService.handle(body, auth);
  }

  // ─── Payment history ──────────────────────────────────────────────────────

  @Get('history')
  @UseGuards(JwtAuthGuard)
  history(
    @CurrentUser() user: AuthUser,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.paymentsService.getHistory(user.id, +page, +limit);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.paymentsService.getOne(id, user.id);
  }

  // ─── Admin ────────────────────────────────────────────────────────────────

  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  adminList(
    @Query('page') page = '1',
    @Query('limit') limit = '20',
    @Query('status') status?: string,
  ) {
    return this.paymentsService.adminList(+page, +limit, status);
  }
}
