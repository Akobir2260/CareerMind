import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { CourseStatus, Level } from '@prisma/client';

export class CourseFilterDto {
  @IsOptional() @IsUUID()
  categoryId?: string;

  @IsOptional() @IsEnum(Level)
  level?: Level;

  @IsOptional() @IsEnum(['uz', 'ru', 'tr', 'en'])
  language?: string;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  minPrice?: number;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  maxPrice?: number;

  @IsOptional() @IsEnum(CourseStatus)
  status?: CourseStatus;

  @IsOptional() @IsString()
  search?: string;

  @IsOptional() @IsEnum(['popular', 'newest', 'price_asc', 'price_desc'])
  sort?: 'popular' | 'newest' | 'price_asc' | 'price_desc';

  @IsOptional() @IsNumber() @Min(1) @Type(() => Number)
  page?: number = 1;

  @IsOptional() @IsNumber() @Min(1) @Max(50) @Type(() => Number)
  limit?: number = 12;
}
