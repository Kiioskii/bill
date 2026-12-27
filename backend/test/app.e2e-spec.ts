import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import * as jwt from 'jsonwebtoken';
import { AppModule } from 'src/app.module';
import { configureApp } from 'src/app.setup';

// Pełna aplikacja (guardy, ValidationPipe, filtr wyjątków) bez wywołań Supabase:
// sprawdzamy tylko ścieżki, które kończą się przed warstwą danych.
describe('App (e2e)', () => {
  let app: INestApplication<App>;
  const token = jwt.sign({ sub: 'user-a' }, process.env.SUPABASE_JWT_KEY!);
  const auth = { Authorization: `Bearer ${token}` };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /healthz i /readyz bez tokena -> 200', async () => {
    await request(app.getHttpServer())
      .get('/healthz')
      .expect(200, { status: 'ok' });
    await request(app.getHttpServer()).get('/readyz').expect(200);
  });

  it('endpointy danych bez tokena -> 401 (Bill fix pkt 9)', async () => {
    await request(app.getHttpServer())
      .get('/documents/listByCategory?categoryId=cat1')
      .expect(401);
  });

  it('nieznane pola w body -> 400 (Bill fix pkt 12)', async () => {
    const res = await request(app.getHttpServer())
      .post('/categories/create')
      .set(auth)
      .send({ name: 'a', icon: 'FaBook', color: 'blue', user_id: 'user-b' })
      .expect(400);
    expect((res.body as { message: string[] }).message).toContain(
      'property user_id should not exist',
    );
  });

  it('PATCH /documents/edit kolumny user_id -> 400 (Bill fix pkt 10)', async () => {
    await request(app.getHttpServer())
      .patch('/documents/edit')
      .set(auth)
      .send({ documentId: 'd1', column: 'user_id', value: 'user-b' })
      .expect(400);
  });

  it('upload: zły typ -> 415, za duży plik -> 413 (Bill fix pkt 28)', async () => {
    await request(app.getHttpServer())
      .post('/documents/upload')
      .set(auth)
      .field('name', 'x')
      .field('categoryId', 'cat1')
      .attach('file', Buffer.from('MZ'), {
        filename: 'evil.exe',
        contentType: 'application/x-msdownload',
      })
      .expect(415);

    await request(app.getHttpServer())
      .post('/documents/upload')
      .set(auth)
      .field('name', 'x')
      .field('categoryId', 'cat1')
      .attach('file', Buffer.alloc(20 * 1024 * 1024 + 1), {
        filename: 'big.pdf',
        contentType: 'application/pdf',
      })
      .expect(413);
  });

  it('CORS wpuszcza tylko skonfigurowany origin (Bill fix pkt 28)', async () => {
    const allowed = await request(app.getHttpServer())
      .get('/healthz')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173',
    );

    const other = await request(app.getHttpServer())
      .get('/healthz')
      .set('Origin', 'https://evil.example');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });
});
