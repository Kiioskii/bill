import { Controller, Get } from '@nestjs/common';

/**
 * Probe'y Kubernetesa (bez auth).
 * - /healthz (liveness): proces żyje i obsługuje HTTP.
 * - /readyz (readiness): aplikacja zainicjalizowana (konfiguracja zwalidowana przy starcie
 *   w config/env.ts). Celowo nie sprawdza Supabase/pdf-service, żeby awaria zależności
 *   nie wyłączała z ruchu wszystkich podów naraz.
 */
@Controller()
export class HealthController {
  @Get('healthz')
  healthz() {
    return { status: 'ok' };
  }

  @Get('readyz')
  readyz() {
    return { status: 'ready' };
  }
}
