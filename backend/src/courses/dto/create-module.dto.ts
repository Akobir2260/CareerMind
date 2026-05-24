import { IsNumber, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateModuleDto {
  @IsString() @MinLength(2) @MaxLength(500)
  title: string;

  @IsOptional() @IsNumber() @Min(0) @Type(() => Number)
  orderIndex?: number;
}
