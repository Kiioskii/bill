import { BeforeApplicationShutdown, Injectable, Logger } from '@nestjs/common';

/**
 * Graceful shutdown pod Kubernetesa.
 *
 * Po SIGTERM (enableShutdownHooks w main.ts) Nest woła beforeApplicationShutdown
 * ZANIM zamknie serwer HTTP. Wtedy:
 * 1. oznaczamy pod jako nie-gotowy: /readyz zwraca 503,
 * 2. czekamy SHUTDOWN_DELAY_MS, cały czas obsługując requesty, żeby Service/ALB
 *    zdążyły wyrejestrować pod (inaczej część ruchu trafia w zamknięty port),
 * 3. Nest zamyka serwer HTTP (dokańcza trwające requesty) i kończy proces.
 *
 * SHUTDOWN_DELAY_MS musi być mniejsze niż terminationGracePeriodSeconds poda
 * (domyślnie 30 s). Lokalnie domyślnie 0, żeby Ctrl+C działał od razu.
 */
@Injectable()
export class ShutdownService implements BeforeApplicationShutdown {
  private readonly logger = new Logger(ShutdownService.name);
  private shuttingDown = false;

  get isShuttingDown(): boolean {
    return this.shuttingDown;
  }

  async beforeApplicationShutdown(signal?: string): Promise<void> {
    this.shuttingDown = true;
    const delayMs = Number(process.env.SHUTDOWN_DELAY_MS ?? 0);
    this.logger.log(
      `Received ${signal ?? 'shutdown'}, readiness off, draining for ${delayMs} ms`,
    );
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
