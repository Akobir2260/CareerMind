import { IsString, IsOptional, IsUrl, IsInt, Min, Max, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  learningGoal?: string;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(480)
  dailyGoalMin?: number;
}
