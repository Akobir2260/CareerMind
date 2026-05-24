import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { CertificatesService } from './certificates.service';
import { CertificatesController } from './certificates.controller';
import { CertificateProcessor } from './certificate.processor';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'certificate-generate' }),
  ],
  providers: [CertificatesService, CertificateProcessor],
  controllers: [CertificatesController],
  exports: [CertificatesService],
})
export class CertificatesModule {}
