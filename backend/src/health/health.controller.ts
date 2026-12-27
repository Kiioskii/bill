import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ShutdownService } from './shutdown.service';

/**
 * Probe'y Kubernetesa (bez auth).
 * - /healthz (liveness): proces żyje i obsługuje HTTP. Także w trakcie zamykania,
 *   żeby kubelet nie restartował poda, który właśnie się wygasza.
 * - /readyz (readiness): aplikacja zainicjalizowana (konfiguracja zwalidowana przy starcie
 *   w config/env.ts) i nie zamyka się (503 po SIGTERM, patrz ShutdownService).
 *   Celowo nie sprawdza Supabase/pdf-service, żeby awaria zależności
 *   nie wyłączała z ruchu wszystkich podów naraz.
 */
@Controller()
export class HealthController {
  constructor(private readonly shutdown: ShutdownService) {}

  @Get('healthz')
  healthz() {
    return { status: 'ok' };
  }

  @Get('readyz')
  readyz() {
    if (this.shutdown.isShuttingDown) {
      throw new ServiceUnavailableException('Shutting down');
    }
    return { status: 'ready' };
  }
}
