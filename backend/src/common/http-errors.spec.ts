import {
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { toHttpError } from './http-errors';

describe('toHttpError (Bill fix pkt 22)', () => {
  beforeAll(() => jest.spyOn(Logger.prototype, 'error').mockImplementation());

  it('przepuszcza wyjątki HTTP bez zmian', () => {
    const notFound = new NotFoundException('Quiz not found');
    expect(toHttpError(notFound, 'fallback')).toBe(notFound);
  });

  it('zamienia inne błędy na 500 bez szczegółów z Supabase', () => {
    const result = toHttpError(
      new Error('duplicate key value violates unique constraint secret_idx'),
      'Create new category failed',
    );
    expect(result).toBeInstanceOf(InternalServerErrorException);
    expect(result.message).toBe('Create new category failed');
  });
});
