import { applyDecorators } from '@nestjs/common';
import { IsString, Matches } from 'class-validator';

/**
 * Identyfikator wiersza w bazie (uuid albo liczba): tylko litery, cyfry i '-'.
 * Celowo nie @IsUUID(), bo typ kolumn id w Supabase nie jest potwierdzony.
 * Identyfikatory plików (fileId) generujemy sami jako UUID v4 – tam używaj @IsUUID('4').
 */
export function IsDbId() {
  return applyDecorators(
    IsString(),
    Matches(/^[A-Za-z0-9-]{1,64}$/, {
      message: '$property must be a valid id',
    }),
  );
}
