import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { supabase } from 'src/config/supabase';
import { AgentService } from 'src/agent/agent.service';
import { FilesService } from 'src/files/files.service';
import { createQueryMock, queueQueries } from '../../test/supabase-query.mock';
import { QuizzesService } from './quizzes.service';

jest.mock('src/config/supabase', () => ({
  supabase: { from: jest.fn(), storage: { from: jest.fn() } },
}));

const fromMock = supabase.from as unknown as jest.Mock;
const owned = () => createQueryMock({ data: { id: 'q1' }, error: null });
const notOwned = () => createQueryMock({ data: null, error: null });

describe('QuizzesService', () => {
  let service: QuizzesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizzesService,
        { provide: AgentService, useValue: {} },
        { provide: FilesService, useValue: {} },
      ],
    }).compile();
    service = module.get(QuizzesService);
  });

  describe('getQuizData', () => {
    it('zwraca 404 dla cudzego quizu (IDOR, Bill fix pkt 11)', async () => {
      const ownerCheck = notOwned();
      queueQueries(fromMock, [['quizzes', ownerCheck]]);

      await expect(
        service.getQuizData({ userId: 'user-b', quizId: 'q1' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(ownerCheck.eqFilters()).toEqual([
        ['id', 'q1'],
        ['owner_id', 'user-b'],
      ]);
    });

    it('łączy pytania ze wszystkich plików (Bill fix pkt 19)', async () => {
      const quizRow = {
        title: 'Quiz',
        data: [
          { quiz: [{ question: 'pyt1' }] },
          { quiz: [{ question: 'pyt2' }, { question: 'pyt3' }] },
        ],
        quiz_progress: [{ answered_count: 2 }],
        favorite_questions: [{ question: 2 }],
      };
      queueQueries(fromMock, [
        ['quizzes', owned()],
        ['quizzes', createQueryMock({ data: [quizRow], error: null })],
      ]);

      const result = await service.getQuizData({
        userId: 'user-a',
        quizId: 'q1',
      });

      expect(result.questions.map((q) => q.question)).toEqual([
        'pyt1',
        'pyt2',
        'pyt3',
      ]);
      expect(result.questions.map((q) => q.isFavorite)).toEqual([
        false,
        false,
        true,
      ]);
      expect(result.progress).toBe(2);
    });
  });

  it.each([
    [
      'makeProgress',
      (s: QuizzesService) =>
        s.makeProgress({ userId: 'user-b', quizId: 'q1', progress: 1 }),
    ],
    [
      'setFavoriteQuestion',
      (s: QuizzesService) =>
        s.setFavoriteQuestion({ userId: 'user-b', quizId: 'q1', question: 0 }),
    ],
    [
      'unsetFavoriteQuestion',
      (s: QuizzesService) =>
        s.unsetFavoriteQuestion({
          userId: 'user-b',
          quizId: 'q1',
          question: 0,
        }),
    ],
    [
      'saveResult',
      (s: QuizzesService) =>
        s.saveResult({ userId: 'user-b', quizId: 'q1', answers: [] }),
    ],
    [
      'toggleFavorite',
      (s: QuizzesService) =>
        s.toggleFavorite({ userId: 'user-b', quizId: 'q1', isFavorite: true }),
    ],
    [
      'updateQuiz',
      (s: QuizzesService) =>
        s.updateQuiz({ userId: 'user-b', quizId: 'q1', questions: [] }),
    ],
  ])('%s: 404 i brak zapisu dla cudzego quizu', async (_name, call) => {
    queueQueries(fromMock, [['quizzes', notOwned()]]);

    await expect(call(service)).rejects.toBeInstanceOf(NotFoundException);
    // tylko zapytanie sprawdzające właściciela, żadnego zapisu
    expect(fromMock).toHaveBeenCalledTimes(1);
  });

  it('updateQuiz zapisuje po id + owner_id (Bill fix pkt 18)', async () => {
    const update = createQueryMock({ data: null, error: null });
    queueQueries(fromMock, [
      ['quizzes', owned()],
      ['quizzes', update],
    ]);

    await service.updateQuiz({
      userId: 'user-a',
      quizId: 'q1',
      questions: [
        {
          question: 'Nowe?',
          isFavorite: true,
          answers: [
            { text: 'tak', correct: true },
            { text: 'nie', correct: false },
          ],
        },
      ],
    });

    expect(update.update).toHaveBeenCalledWith({
      data: [
        {
          quiz: [
            {
              question: 'Nowe?',
              answers: [
                { text: 'tak', correct: true },
                { text: 'nie', correct: false },
              ],
            },
          ],
        },
      ],
      questions_count: 1,
    });
    expect(update.eqFilters()).toEqual([
      ['id', 'q1'],
      ['owner_id', 'user-a'],
    ]);
  });
});
