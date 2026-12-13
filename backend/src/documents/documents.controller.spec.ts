import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

describe('DocumentsController', () => {
  it('tworzy się z zamockowanym serwisem', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentsController],
      providers: [{ provide: DocumentsService, useValue: {} }],
    }).compile();

    expect(module.get(DocumentsController)).toBeDefined();
  });
});
