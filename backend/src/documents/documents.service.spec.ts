import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { supabase } from 'src/config/supabase';
import { createQueryMock, queueQueries } from '../../test/supabase-query.mock';
import { DocumentsService } from './documents.service';

jest.mock('src/config/supabase', () => ({
  supabase: { from: jest.fn(), storage: { from: jest.fn() } },
}));
jest.mock('uuid', () => ({ v4: () => 'mocked-uuid' }));

const fromMock = supabase.from as unknown as jest.Mock;
const storageFromMock = supabase.storage.from as unknown as jest.Mock;

describe('DocumentsService', () => {
  let service: DocumentsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [DocumentsService],
    }).compile();
    service = module.get(DocumentsService);
  });

  describe('uploadFile', () => {
    const file = {
      originalname: 'test.pdf',
      mimetype: 'application/pdf',
      buffer: Buffer.from('pdf'),
    } as Express.Multer.File;

    it('zapisuje plik pod userId/uuid i dodaje wiersz dokumentu', async () => {
      const upload = jest.fn().mockResolvedValue({ error: null });
      storageFromMock.mockReturnValue({ upload });
      const category = createQueryMock({ data: { id: 'cat1' }, error: null });
      const insert = createQueryMock({ data: { id: 'd1' }, error: null });
      queueQueries(fromMock, [
        ['categories', category],
        ['documents', insert],
      ]);

      const result = await service.uploadFile({
        name: 'Doc',
        categoryId: 'cat1',
        file,
        userId: 'user-a',
      });

      expect(result).toEqual({ id: 'd1' });
      expect(upload).toHaveBeenCalledWith('user-a/mocked-uuid', file.buffer, {
        contentType: 'application/pdf',
      });
      expect(insert.insert).toHaveBeenCalledWith([
        expect.objectContaining({ user_id: 'user-a', file_id: 'mocked-uuid' }),
      ]);
    });

    it('odrzuca cudzą kategorię przed zapisem pliku (Bill fix N4)', async () => {
      const upload = jest.fn();
      storageFromMock.mockReturnValue({ upload });
      const category = createQueryMock({ data: null, error: null });
      queueQueries(fromMock, [['categories', category]]);

      await expect(
        service.uploadFile({
          name: 'Doc',
          categoryId: 'cat-of-user-b',
          file,
          userId: 'user-a',
        }),
      ).rejects.toThrow(NotFoundException);
      expect(category.eqFilters()).toEqual([
        ['id', 'cat-of-user-b'],
        ['user_id', 'user-a'],
      ]);
      expect(upload).not.toHaveBeenCalled();
    });

    it('nie zapisuje wiersza, gdy upload do storage się nie powiódł', async () => {
      storageFromMock.mockReturnValue({
        upload: jest.fn().mockResolvedValue({ error: new Error('fail') }),
      });
      queueQueries(fromMock, [
        ['categories', createQueryMock({ data: { id: 'cat1' }, error: null })],
      ]);

      await expect(
        service.uploadFile({
          name: 'Doc',
          categoryId: 'cat1',
          file,
          userId: 'user-a',
        }),
      ).rejects.toThrow('File upload error');
      expect(fromMock).toHaveBeenCalledTimes(1); // tylko sprawdzenie kategorii, bez insertu
    });
  });

  it('getDocumentListByCategory filtruje po użytkowniku (Bill fix pkt 9)', async () => {
    const list = createQueryMock({ data: [], error: null });
    queueQueries(fromMock, [['documents', list]]);

    await expect(
      service.getDocumentListByCategory('user-b', 'cat1', 0, 10),
    ).resolves.toEqual([]);
    expect(list.eqFilters()).toEqual([
      ['category_id', 'cat1'],
      ['user_id', 'user-b'],
    ]);
  });

  describe('editDocument (Bill fix pkt 10)', () => {
    it('nie pozwala przenieść dokumentu do cudzej kategorii', async () => {
      queueQueries(fromMock, [
        ['categories', createQueryMock({ data: null, error: null })],
      ]);

      await expect(
        service.editDocument({
          userId: 'user-a',
          documentId: 'd1',
          column: 'category_id',
          value: 'cat-b',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(fromMock).toHaveBeenCalledTimes(1);
    });

    it('404, gdy dokument nie należy do użytkownika', async () => {
      const update = createQueryMock({ data: [], error: null });
      queueQueries(fromMock, [['documents', update]]);

      await expect(
        service.editDocument({
          userId: 'user-b',
          documentId: 'd1',
          column: 'name',
          value: 'hack',
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(update.eqFilters()).toEqual([
        ['user_id', 'user-b'],
        ['id', 'd1'],
      ]);
    });
  });
});
