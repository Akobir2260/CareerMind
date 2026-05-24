import {
  IsBoolean, IsEnum, IsNumber, IsOptional,
  IsString, MaxLength, Min, MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';
import { LessonType } from '@prisma/client';

export class CreateLessonDto {
  @IsString() @MinLength(2) @MaxLength(500)
  title: string;

  @IsEnum(LessonType)
  type: LessonType;

  @IsOptional() @IsString()
  youtubeVideoId?: string;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  videoDurationSec?: number;

  @IsOptional() @IsString()
  content?: string;

  @IsOptional()
  resources?: { name: string; url: string; type: string }[];

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  orderIndex?: number;

  @IsOptional() @IsBoolean()
  isFreePreview?: boolean;
}
