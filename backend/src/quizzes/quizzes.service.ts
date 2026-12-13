import { AgentService } from './../agent/agent.service';
import {
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { supabase } from 'src/config/supabase';
import { CreateQuizDto } from './dto/create-quiz-dto';
import { FilesService } from 'src/files/files.service';
import { ListQuizDto } from './dto/list-quiz-dto';
import { ListQuizResponse } from './dto/list-quiz-response';
import { QuizAnswerDto, QuizQuestionDto } from './dto/quiz-requests.dto';

@Injectable()
export class QuizzesService {
  constructor(
    private readonly agentService: AgentService,
    private readonly fileService: FilesService,
  ) {}

  /**
   * Backend używa klucza service-role (omija RLS), więc każdą operację
   * na quizie po quizId trzeba poprzedzić sprawdzeniem właściciela.
   * Wołane przed blokami try/catch, żeby 404 nie zamieniało się w 500.
   */
  private async assertQuizOwner(userId: string, quizId: string) {
    const { data, error } = await supabase
      .from('quizzes')
      .select('id')
      .eq('id', quizId)
      .eq('owner_id', userId)
      .maybeSingle();

    if (error || !data) throw new NotFoundException('Quiz not found');
  }

  async createQuiz(dto: CreateQuizDto & { userId: string }) {
    try {
      const {
        userId,
        title,
        description,
        fileIds,
        questionsCount,
        difficulty,
        icon,
        color,
      } = dto;

      const promiseArr = fileIds.map(async (fileId) => {
        const fileName = `${userId}/${fileId}`;
        const { docs } = await this.fileService.processFile(
          fileName,
          userId!,
          4500,
        );
        const quiz = await this.agentService.generateQuiz(
          title,
          description,
          docs,
        );
        return quiz;
      });

      const quizArr = await Promise.all(promiseArr);
      const count: number = quizArr
        .flat()
        .reduce((acc, item) => acc + (item?.quiz?.length ?? 0), 0);

      const quizRow = {
        owner_id: dto.userId!,
        title,
        description,
        data: quizArr.flat(),
        questions_count: count,
        file_ids: dto.fileIds,
        color,
        icon,
        difficulty,
      };

      const { data, error } = await supabase
        .from('quizzes')
        .insert([quizRow])
        .select()
        .single();

      if (error || !data) {
        console.log('error', error);
        throw new Error(error?.message);
      }

      const quizData = {
        user_id: userId,
        quiz_id: data.id,
      };

      const quizPromiseArr = [
        supabase.from('favorite_quizzes').insert([quizData]),
        supabase.from('quiz_progress').insert([quizData]),
      ];

      await Promise.all(quizPromiseArr);
    } catch (err: any) {
      console.log('err', err);
      throw new Error(err?.message || 'Create new quiz failed');
    }
  }

  async listQuiz(dto: ListQuizDto): Promise<ListQuizResponse[]> {
    const { userId } = dto;
    try {
      const quizPromise = supabase
        .from('quizzes')
        .select(
          'id, title, description, questions_count, color, icon, difficulty, quiz_progress( answered_count)',
        )
        .eq('owner_id', userId);

      const favoritesPromise = supabase
        .from('favorite_quizzes')
        .select('quiz_id')
        .eq('user_id', userId)
        .eq('favorite', true);

      const resultsPromise = supabase
        .from('quiz_results')
        .select('quiz_id')
        .eq('user_id', userId);

      const [quizzesRes, favoritesRes, resultsRes] = await Promise.all([
        quizPromise,
        favoritesPromise,
        resultsPromise,
      ]);

      if (
        quizzesRes.error ||
        favoritesRes.error ||
        resultsRes.error ||
        !quizzesRes.data
      ) {
        throw new Error(
          quizzesRes.error?.message ||
            favoritesRes.error?.message ||
            resultsRes.error?.message ||
            'Supabase list quizzes error',
        );
      }

      const favoriteSet = new Set(
        (favoritesRes.data ?? []).map((item) => item.quiz_id),
      );
      const completedSet = new Set(
        (resultsRes.data ?? []).map((item) => item.quiz_id),
      );

      const response = (quizzesRes.data ?? []).map((item: any) => {
        return {
          ...item,
          isFavorite: favoriteSet.has(item.id),
          completed: completedSet.has(item.id),
        };
      });

      return response;
    } catch (err: any) {
      if (err instanceof Error) {
        console.error('Unexpected error: ', err.message);
        throw err;
      }
      throw new Error('Unknown error occurred while listing quizzes');
    }
  }

  async toggleFavorite(dto: {
    userId: string;
    quizId: string;
    isFavorite: boolean;
  }) {
    await this.assertQuizOwner(dto.userId, dto.quizId);
    try {
      const { userId, quizId, isFavorite } = dto;

      const { data, error } = await supabase
        .from('favorite_quizzes')
        .update({ favorite: isFavorite })
        .eq('user_id', userId)
        .eq('quiz_id', quizId);

      if (error) {
        throw new Error(error?.message || 'Add to favorites supabase error');
      }
      return data;
    } catch (err: any) {
      console.error('err', err);
      throw new Error(err?.message || 'Add to favorites failed');
    }
  }

  async getQuizData(dto: { userId: string; quizId: string }) {
    const { userId, quizId } = dto;
    await this.assertQuizOwner(userId, quizId);

    try {
      const { data, error } = await supabase
        .from('quizzes')
        .select(
          'title, data,icon, color, questions_count, quiz_progress( answered_count ), favorite_questions( question )',
        )
        .eq('id', quizId)
        .eq('owner_id', userId);

      if (error) {
        throw new Error(error?.message || 'Get quiz data failed');
      }
      if (!data?.length) throw new NotFoundException('Quiz not found');

      const favoriteArr = data[0].favorite_questions.map(
        (item) => item.question,
      );

      // data = [{ quiz: [...] }, ...] – jeden wpis na plik źródłowy; łączymy pytania ze wszystkich
      // (wcześniej reduce zwracał tylko pytania z ostatniego pliku)
      const questionsData: any[] = (data[0].data ?? []).flatMap(
        (item: { quiz?: unknown[] }) => item?.quiz ?? [],
      );

      const questions = questionsData.map((item, index) => {
        return { ...item, isFavorite: favoriteArr.includes(index) };
      });

      const progress = data[0]?.quiz_progress[0]?.answered_count;

      const response = {
        ...data[0],
        questions,
        progress,
      };

      return response;
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      console.error('err', err);
      throw new Error(err?.message || 'Get quiz data failed');
    }
  }

  async makeProgress(data: {
    userId: string;
    quizId: string;
    progress: number;
  }) {
    const { userId, quizId, progress } = data;
    await this.assertQuizOwner(userId, quizId);
    try {
      const { error } = await supabase
        .from('quiz_progress')
        .update({ answered_count: +progress })
        .eq('user_id', userId)
        .eq('quiz_id', quizId);

      if (error) {
        throw new Error(error?.message || 'Get quiz data failed');
      }
      return;
    } catch (err: any) {
      console.error('err', err);
      throw new Error(err?.message || 'Add to favorites failed');
    }
  }

  async setFavoriteQuestion(data: {
    userId: string;
    quizId: string;
    question: number;
  }) {
    const { userId, quizId, question } = data;
    await this.assertQuizOwner(userId, quizId);
    const insertData = {
      user_id: userId,
      quiz_id: quizId,
      question,
    };
    try {
      const { error } = await supabase
        .from('favorite_questions')
        .insert([insertData]);

      if (error) {
        throw new Error(error?.message || 'Add favorite question failed');
      }
      return;
    } catch (err: any) {
      console.error('err', err);
      throw new Error(err?.message || 'Add favorite question failed');
    }
  }

  async unsetFavoriteQuestion(data: {
    userId: string;
    quizId: string;
    question: number;
  }) {
    const { userId, quizId, question } = data;
    await this.assertQuizOwner(userId, quizId);

    try {
      const { error } = await supabase
        .from('favorite_questions')
        .delete()
        .eq('user_id', userId)
        .eq('quiz_id', quizId)
        .eq('question', question);

      if (error) {
        throw new Error(error?.message || 'Remove favorite question failed');
      }
      return;
    } catch (err: any) {
      console.error('err', err);
      throw new Error(err?.message || 'Remove favorite question failed');
    }
  }

  async saveResult(data: {
    quizId: string;
    userId: string;
    answers: QuizAnswerDto[];
  }) {
    const { quizId, userId, answers } = data;
    await this.assertQuizOwner(userId, quizId);

    try {
      const insertData = {
        quiz_id: quizId,
        user_id: userId,
        correct_count: answers.filter((a) => a.status === 'correct').length,
        total_count: answers.length,
        answers,
      };

      const { error } = await supabase
        .from('quiz_results')
        .insert([insertData]);
      if (error) {
        throw new Error(error?.message || 'Save quiz result failed');
      }
      return;
    } catch (err: any) {
      console.error('err', err);
      throw new Error(err?.message || 'Remove favorite question failed');
    }
  }

  async updateQuiz(data: {
    quizId: string;
    userId: string;
    questions: QuizQuestionDto[];
  }) {
    const { quizId, userId, questions } = data;
    await this.assertQuizOwner(userId, quizId);

    // Ten sam kształt co przy tworzeniu quizu: data = [{ quiz: [...] }]
    const quiz = questions.map(({ question, answers }) => ({
      question,
      answers: answers.map(({ text, correct }) => ({ text, correct })),
    }));

    // Kolumny jak w insercie z createQuiz: id i owner_id (wcześniej quiz_id / user_id, których nie ma)
    const { error } = await supabase
      .from('quizzes')
      .update({ data: [{ quiz }], questions_count: quiz.length })
      .eq('id', quizId)
      .eq('owner_id', userId);

    if (error) {
      console.error('err', error);
      throw new Error(error.message || 'Update quiz failed');
    }
  }
}
