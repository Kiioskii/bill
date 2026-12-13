import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { IsDbId } from 'src/common/validation';

export class QuizIdQueryDto {
  @IsDbId()
  quizId: string;
}

export class MakeProgressQueryDto extends QuizIdQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  progress: number;
}

export class FavoriteQuestionQueryDto extends QuizIdQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(0)
  question: number;
}

export class ToggleFavoriteDto extends QuizIdQueryDto {
  @IsBoolean()
  isFavorite: boolean;
}

export class QuizAnswerDto {
  @IsString()
  @MaxLength(5000)
  question: string;

  @IsIn(['correct', 'incorrect', 'skipped'])
  status: 'correct' | 'incorrect' | 'skipped';

  @IsBoolean()
  isFavorite: boolean;
}

export class SaveResultDto extends QuizIdQueryDto {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerDto)
  answers: QuizAnswerDto[];
}

export class UpdateQuizDto extends QuizIdQueryDto {
  // Struktura pytań walidowana przy przepisywaniu edycji quizu (Bill fix pkt 18)
  @IsArray()
  @ArrayMaxSize(100)
  quiz: unknown[];
}
