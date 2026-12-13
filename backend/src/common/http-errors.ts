import {
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

const logger = new Logger('HttpErrors');

/**
 * Do bloków catch w serwisach: wyjątki HTTP (404, 400…) przechodzą bez zmian,
 * a każdy inny błąd jest logowany i zamieniany na 500 z ogólnym komunikatem
 * (bez przekazywania klientowi treści błędów Supabase/OpenAI).
 */
export function toHttpError(err: unknown, message: string): HttpException {
  if (err instanceof HttpException) return err;
  logger.error(message, err instanceof Error ? err.stack : JSON.stringify(err));
  return new InternalServerErrorException(message);
}
