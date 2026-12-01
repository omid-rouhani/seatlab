import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const responseSchema = z.strictObject({
  id: z.uuidv7(),
  slug: z.string(),
  title: z.string(),
  capacity: z.number().int().positive(),
  available: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
});

describe('Workshops API with PostgreSQL', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns a bounded list and reads its seeded workshop by id', async () => {
    const listResponse = await request(app.getHttpServer())
      .get('/api/workshops')
      .expect(200);
    const workshops = z.array(responseSchema).max(20).parse(listResponse.body);
    const workshop = workshops.find(
      (item) => item.slug === 'postgres-concurrency',
    );
    expect(workshop).toBeDefined();
    if (!workshop) throw new Error('Run the seed before the e2e suite');
    expect(workshop.available).toBeLessThanOrEqual(workshop.capacity);

    await request(app.getHttpServer())
      .get(`/api/workshops/${workshop.id}`)
      .expect(200)
      .expect(workshop);
  });

  it.each(['not-a-uuid', '550e8400-e29b-41d4-a716-446655440000'])(
    'rejects invalid or wrong-version id: %s',
    async (id) => {
      await request(app.getHttpServer())
        .get(`/api/workshops/${id}`)
        .expect(400);
    },
  );

  it('returns 404 for a well-formed UUIDv7 with no row', async () => {
    await request(app.getHttpServer())
      .get('/api/workshops/00000000-0000-7000-8000-000000000000')
      .expect(404)
      .expect({
        message: 'Workshop not found',
        error: 'Not Found',
        statusCode: 404,
      });
  });
});
