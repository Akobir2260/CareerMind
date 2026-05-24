import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';

export class SendMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  content: string;

  // Optional: send current lesson context so AI can answer specifically
  @IsOptional()
  @IsString()
  @MaxLength(200)
  lessonTitle?: string;
}
