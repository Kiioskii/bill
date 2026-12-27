import { ServiceUnavailableException } from '@nestjs/common';
import { HealthController } from './health.controller';
import { ShutdownService } from './shutdown.service';

describe('HealthController (Bill fix pkt 25)', () => {
  let shutdown: ShutdownService;
  let controller: HealthController;

  beforeEach(() => {
    delete process.env.SHUTDOWN_DELAY_MS;
    shutdown = new ShutdownService();
    controller = new HealthController(shutdown);
  });

  it('/healthz i /readyz odpowiadają bez zależności', () => {
    expect(controller.healthz()).toEqual({ status: 'ok' });
    expect(controller.readyz()).toEqual({ status: 'ready' });
  });

  it('po SIGTERM /readyz -> 503, a /healthz nadal 200', async () => {
    await shutdown.beforeApplicationShutdown('SIGTERM');

    expect(() => controller.readyz()).toThrow(ServiceUnavailableException);
    expect(controller.healthz()).toEqual({ status: 'ok' });
  });

  it('czeka SHUTDOWN_DELAY_MS przed zamknięciem serwera', async () => {
    jest.useFakeTimers();
    process.env.SHUTDOWN_DELAY_MS = '5000';
    let done = false;

    const pending = shutdown
      .beforeApplicationShutdown('SIGTERM')
      .then(() => (done = true));
    await jest.advanceTimersByTimeAsync(4999);
    expect(done).toBe(false);
    expect(shutdown.isShuttingDown).toBe(true);

    await jest.advanceTimersByTimeAsync(1);
    await pending;
    expect(done).toBe(true);
    jest.useRealTimers();
  });
});
