import { Test, TestingModule } from '@nestjs/testing';
import { QuizzesController } from './quizzes.controller';
import { QuizzesService } from './quizzes.service';

describe('QuizzesController', () => {
  it('tworzy się z zamockowanym serwisem', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuizzesController],
      providers: [{ provide: QuizzesService, useValue: {} }],
    }).compile();

    expect(module.get(QuizzesController)).toBeDefined();
  });
});
