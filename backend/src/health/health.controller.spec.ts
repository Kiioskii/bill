import { HealthController } from './health.controller';

describe('HealthController (Bill fix pkt 25)', () => {
  const controller = new HealthController();

  it('/healthz i /readyz odpowiadają bez zależności', () => {
    expect(controller.healthz()).toEqual({ status: 'ok' });
    expect(controller.readyz()).toEqual({ status: 'ready' });
  });
});
