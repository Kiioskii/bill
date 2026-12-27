import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export const QUESTIONS_COUNT = [
  'Auto',
  '10',
  '20',
  '30',
  '50',
  '70',
  '100',
] as const;
export const DIFFICULTIES = [
  'beginner',
  'easy',
  'medium',
  'hard',
  'expert',
] as const;

type QuestionsCount = (typeof QUESTIONS_COUNT)[number];
type Difficulty = (typeof DIFFICULTIES)[number];

export class CreateQuizDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsString()
  @MaxLength(2000)
  description: string;

  // Trafiają do ścieżki w storage i dalej do pdftohtml – tylko UUID v4
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(10)
  @IsUUID('4', { each: true })
  fileIds: string[];

  @IsIn(QUESTIONS_COUNT)
  questionsCount: QuestionsCount;

  @IsIn(DIFFICULTIES)
  difficulty: Difficulty;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  color: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  icon: string | null;
}
