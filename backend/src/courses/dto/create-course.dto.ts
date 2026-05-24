import {
  IsString, IsEnum, IsNumber, IsOptional, IsBoolean,
  IsUUID, MinLength, MaxLength, Min, IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Level } from '@prisma/client';

export class CreateCourseDto {
  @IsString() @MinLength(5) @MaxLength(500)
  title: string;

  @IsString() @MinLength(20)
  description: string;

  @IsString() @MinLength(10) @MaxLength(500)
  shortDescription: string;

  @IsNumber() @Min(0) @Type(() => Number)
  price: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  discountPrice?: number;

  @IsEnum(Level)
  level: Level;

  @IsString()
  language: string;

  @IsUUID()
  categoryId: string;

  @IsOptional() @IsUrl()
  thumbnailUrl?: string;

  @IsOptional() @IsBoolean()
  aiEnabled?: boolean;

  @IsOptional() @IsString()
  aiSystemPrompt?: string;

  @IsOptional() @IsString()
  aiModel?: string;
}
