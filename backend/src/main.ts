import './config/env';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  configureApp(app);

  // SIGTERM/SIGINT -> hooki cyklu życia (ShutdownService: readiness off + drain),
  // potem zamknięcie serwera HTTP z dokończeniem trwających requestów.
  // Tylko w main.ts: w testach e2e nie rejestrujemy handlerów sygnałów.
  app.enableShutdownHooks();

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
