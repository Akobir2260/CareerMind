import {
  Controller, Post, Get, Delete, Body, Param, Query,
  UseGuards, Res, HttpCode, HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { AiChatService } from './ai-chat.service';
import { SendMessageDto } from './dto/send-message.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

type AuthUser = { id: string };

@Controller('ai-chat')
@UseGuards(JwtAuthGuard)
export class AiChatController {
  constructor(private aiChatService: AiChatService) {}

  // ─── POST /api/ai-chat/:courseId ─ normal (non-streaming) ─────────────────

  @Post(':courseId')
  @Throttle({ short: { limit: 5, ttl: 10000 }, global: { limit: 20, ttl: 60000 } })
  sendMessage(
    @Param('courseId') courseId: string,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.aiChatService.sendMessage(user.id, courseId, dto);
  }

  // ─── POST /api/ai-chat/:courseId/stream ─ SSE streaming ──────────────────

  @Post(':courseId/stream')
  @Throttle({ short: { limit: 5, ttl: 10000 }, global: { limit: 20, ttl: 60000 } })
  async streamMessage(
    @Param('courseId') courseId: string,
    @Body() dto: SendMessageDto,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      await this.aiChatService.streamMessage(
        user.id,
        courseId,
        dto,
        (chunk) => {
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
        },
        (full) => {
          res.write(`data: ${JSON.stringify({ done: true, full })}\n\n`);
          res.end();
        },
      );
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  }

  // ─── GET /api/ai-chat/:courseId ─ history ────────────────────────────────

  @Get(':courseId')
  getHistory(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    return this.aiChatService.getHistory(user.id, courseId, +page, +limit);
  }

  // ─── DELETE /api/ai-chat/:courseId ─ clear ───────────────────────────────

  @Delete(':courseId')
  @HttpCode(HttpStatus.OK)
  clearHistory(
    @Param('courseId') courseId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.aiChatService.clearHistory(user.id, courseId);
  }
}
