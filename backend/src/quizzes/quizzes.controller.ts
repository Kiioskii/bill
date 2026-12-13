import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { QuizzesService } from './quizzes.service';
import { SupabaseJwtGuard } from 'src/auth/supabase-jwt.guard';
import { User } from 'src/auth/auth.decorator';
// Import wartości (nie `import type`): ValidationPipe potrzebuje klasy w runtime
import { CreateQuizDto } from './dto/create-quiz-dto';
import {
  FavoriteQuestionQueryDto,
  MakeProgressQueryDto,
  QuizIdParamDto,
  QuizIdQueryDto,
  SaveResultDto,
  ToggleFavoriteDto,
  UpdateQuizDto,
} from './dto/quiz-requests.dto';

@UseGuards(SupabaseJwtGuard)
@Controller('quizzes')
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post('create')
  async createQuiz(@User('sub') userId: string, @Body() body: CreateQuizDto) {
    return this.quizzesService.createQuiz({ ...body, userId });
  }

  @Get('list')
  async listQuiz(@User('sub') userId: string) {
    return this.quizzesService.listQuiz({ userId });
  }

  @Post('toggleFavorite')
  async toggleFavorite(
    @User('sub') userId: string,
    @Body() { quizId, isFavorite }: ToggleFavoriteDto,
  ) {
    return this.quizzesService.toggleFavorite({ userId, quizId, isFavorite });
  }

  @Get('getQuizData')
  async getQuizData(
    @User('sub') userId: string,
    @Query() { quizId }: QuizIdQueryDto,
  ) {
    return this.quizzesService.getQuizData({ userId, quizId });
  }

  @Get('makeProgress')
  async makeProgress(
    @User('sub') userId: string,
    @Query() { quizId, progress }: MakeProgressQueryDto,
  ) {
    return this.quizzesService.makeProgress({ userId, quizId, progress });
  }

  @Get('setFavoriteQuestion')
  async setFavoriteQuestion(
    @User('sub') userId: string,
    @Query() { quizId, question }: FavoriteQuestionQueryDto,
  ) {
    return this.quizzesService.setFavoriteQuestion({
      userId,
      quizId,
      question,
    });
  }

  @Get('unsetFavoriteQuestion')
  async unsetFavoriteQuestion(
    @User('sub') userId: string,
    @Query() { quizId, question }: FavoriteQuestionQueryDto,
  ) {
    return this.quizzesService.unsetFavoriteQuestion({
      userId,
      quizId,
      question,
    });
  }

  @Post('saveResult')
  async saveResult(
    @User('sub') userId: string,
    @Body() { quizId, answers }: SaveResultDto,
  ) {
    return this.quizzesService.saveResult({ userId, quizId, answers });
  }

  // Edycja pytań quizu (wcześniej myląco: PATCH /quizzes/saveResult)
  @Patch(':id')
  async updateQuiz(
    @User('sub') userId: string,
    @Param() { id }: QuizIdParamDto,
    @Body() { questions }: UpdateQuizDto,
  ) {
    return this.quizzesService.updateQuiz({ userId, quizId: id, questions });
  }
}
