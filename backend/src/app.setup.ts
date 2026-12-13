import { INestApplication, ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

/** Wspólna konfiguracja aplikacji dla main.ts i testów e2e. */
export function configureApp(app: INestApplication) {
  // Walidacja wszystkich DTO: nieznane pola -> 400, typy z query konwertowane przez @Type
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new AllExceptionsFilter());

  // Token idzie w nagłówku Authorization (bez cookies), więc credentials nie są potrzebne.
  // Dozwolone originy z CORS_ORIGINS (po przecinku), domyślnie lokalny frontend.
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: origins,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: false,
  });
}
