import { InternalServerErrorException, Logger } from '@nestjs/common';
import { supabase } from 'src/config/supabase';
import { createQueryMock, queueQueries } from '../../test/supabase-query.mock';
import { CategoriesService } from './categories.service';

jest.mock('src/config/supabase', () => ({
  supabase: { from: jest.fn(), storage: { from: jest.fn() } },
}));

const fromMock = supabase.from as unknown as jest.Mock;

describe('CategoriesService', () => {
  const service = new CategoriesService();
  beforeAll(() => jest.spyOn(Logger.prototype, 'error').mockImplementation());
  beforeEach(() => jest.clearAllMocks());

  it('addCategory nie ignoruje błędu Supabase (Bill fix pkt 23)', async () => {
    queueQueries(fromMock, [
      [
        'categories',
        createQueryMock({ data: null, error: { message: 'boom' } }),
      ],
    ]);

    await expect(
      service.addCategory({ userId: 'u', name: 'n', icon: 'i', color: 'c' }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('getCategoryList filtruje po użytkowniku i zwraca [] zamiast null', async () => {
    const list = createQueryMock({ data: null, error: null });
    queueQueries(fromMock, [['categories', list]]);

    await expect(service.getCategoryList('user-a')).resolves.toEqual([]);
    expect(list.eqFilters()).toEqual([['user_id', 'user-a']]);
  });
});
