import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { GetObjectCommand } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private s3: S3Client | null = null;
  private bucket: string;
  private region: string;

  constructor(private config: ConfigService) {
    this.bucket = config.get<string>('AWS_S3_BUCKET', '');
    this.region = config.get<string>('AWS_REGION', 'us-east-1');

    const accessKeyId = config.get<string>('AWS_ACCESS_KEY_ID', '');
    const secretAccessKey = config.get<string>('AWS_SECRET_ACCESS_KEY', '');

    if (this.bucket && accessKeyId && secretAccessKey) {
      this.s3 = new S3Client({
        region: this.region,
        credentials: { accessKeyId, secretAccessKey },
      });
    } else {
      this.logger.warn('S3 credentials missing — uploads disabled in dev');
    }
  }

  // ─── Upload buffer ────────────────────────────────────────────────────────

  async upload(options: {
    folder: string;
    filename?: string;
    buffer: Buffer;
    mimeType: string;
  }): Promise<string> {
    const filename = options.filename ?? `${randomUUID()}`;
    const key = `${options.folder}/${filename}`;

    if (!this.s3) {
      // Dev fallback: return a fake URL
      this.logger.debug(`[DEV] Would upload to S3: ${key}`);
      return `https://${this.bucket || 'local'}.s3.${this.region}.amazonaws.com/${key}`;
    }

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: options.buffer,
        ContentType: options.mimeType,
      }),
    );

    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  // ─── Signed URL (time-limited access) ────────────────────────────────────

  async getSignedUrl(key: string, expiresInSec = 3600): Promise<string> {
    if (!this.s3) return `https://local.s3.amazonaws.com/${key}`;

    return getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: expiresInSec },
    );
  }

  // ─── Delete ───────────────────────────────────────────────────────────────

  async delete(key: string): Promise<void> {
    if (!this.s3) return;
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}
