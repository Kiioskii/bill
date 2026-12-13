import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsOptional,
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

export class QuizIdParamDto {
  @IsDbId()
  id: string;
}

export class QuizAnswerOptionDto {
  @IsString()
  @MaxLength(2000)
  text: string;

  @IsBoolean()
  correct: boolean;
}

export class QuizQuestionDto {
  @IsString()
  @MaxLength(5000)
  question: string;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => QuizAnswerOptionDto)
  answers: QuizAnswerOptionDto[];

  // Frontend odsyła pytania z flagą ulubionych; ulubione są w osobnej tabeli, więc jej nie zapisujemy
  @IsOptional()
  @IsBoolean()
  isFavorite?: boolean;
}

export class UpdateQuizDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => QuizQuestionDto)
  questions: QuizQuestionDto[];
}
