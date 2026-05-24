import {
  Controller, Get, Param, UseGuards, Res, HttpCode, HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { CertificatesService } from './certificates.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

type AuthUser = { id: string };

@Controller('certificates')
export class CertificatesController {
  constructor(private certificatesService: CertificatesService) {}

  // ─── My certificates ──────────────────────────────────────────────────────

  @Get('my')
  @UseGuards(JwtAuthGuard)
  findMy(@CurrentUser() user: AuthUser) {
    return this.certificatesService.findMy(user.id);
  }

  // ─── Public verification (no auth) ───────────────────────────────────────

  @Get('verify/:shareToken')
  @HttpCode(HttpStatus.OK)
  verify(@Param('shareToken') shareToken: string) {
    return this.certificatesService.verify(shareToken);
  }

  // ─── Download redirect to S3 URL ─────────────────────────────────────────

  @Get(':id/download')
  @UseGuards(JwtAuthGuard)
  async download(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    const cert = await this.certificatesService.findOne(id, user.id);
    res.redirect(cert.pdfUrl);
  }

  // ─── Get single certificate info ──────────────────────────────────────────

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.certificatesService.findOne(id, user.id);
  }
}
