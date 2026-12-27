import { NotFoundException } from '@nestjs/common';
import { supabase } from 'src/config/supabase';
import { TextService } from 'src/text/text.service';
import { FilesService } from './files.service';

jest.mock('src/config/supabase', () => ({
  supabase: { from: jest.fn(), storage: { from: jest.fn() } },
}));

describe('FilesService', () => {
  const service = new FilesService({} as TextService);

  it('getFileFromStorage zwraca 404, gdy pliku nie ma w storage (Bill fix pkt 22)', async () => {
    (supabase.storage.from as unknown as jest.Mock).mockReturnValue({
      download: jest
        .fn()
        .mockResolvedValue({ data: null, error: new Error('x') }),
    });

    await expect(
      service.getFileFromStorage('user-a/missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rozpoznaje kategorie plików po MIME', () => {
    expect(service.getFileCategoryFromMimeType('application/pdf')).toBe(
      'document',
    );
    expect(service.getFileCategoryFromMimeType('text/csv')).toBe('text');
  });
});
