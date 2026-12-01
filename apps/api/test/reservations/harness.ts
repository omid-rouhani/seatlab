import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { AuthClient, sessionCookie } from '../auth/auth-client.js';
import { readAuthTestConfig } from '../auth/auth-test-config.js';
import { ReservationFixtures } from './fixtures.js';

export interface ReservationReply {
  status: number;
  headers: Headers;
  body: unknown;
}

interface RequestOptions {
  key?: string;
  body?: unknown;
  cookie?: string | null;
  instance?: number;
}

export class ReservationHarness {
  private readonly apps: INestApplication[] = [];
  private readonly clients: AuthClient[] = [];
  private readonly config = readAuthTestConfig();
  private readonly owner: Pool;
  readonly fixtures: ReservationFixtures;
  readonly cookies = { a: '', b: '' };

  constructor() {
    // Read the owner URL without replacing the app's runtime identity.
    this.owner = new Pool({
      connectionString: this.config.ownerUrl,
      application_name: 'seatlab-reservations-tests',
      max: 3,
      connectionTimeoutMillis: 2_000,
      statement_timeout: 5_000,
    });
    this.fixtures = new ReservationFixtures(this.owner);
  }

  async start(): Promise<void> {
    try {
      await this.owner.query('SELECT 1');
      for (let index = 0; index < 2; index += 1) {
        const module = await Test.createTestingModule({
          imports: [AppModule],
        }).compile();
        const app = module.createNestApplication();
        this.apps.push(app); // Track before listen(), so failed startup is closed.
        app.useLogger(false);
        configureApp(app);
        await app.listen(0, '127.0.0.1');
        this.clients.push(
          new AuthClient(await app.getUrl(), this.config.origin),
        );
      }
      // Real login on instance 0; the shared database validates these on both.
      this.cookies.a = sessionCookie(
        await this.clients[0].signIn(this.config.customers.a),
      );
      this.cookies.b = sessionCookie(
        await this.clients[0].signIn(this.config.customers.b),
      );
    } catch (error) {
      await this.close();
      throw error;
    }
  }

  async reserve(
    workshopId: string,
    options: RequestOptions = {},
  ): Promise<ReservationReply> {
    const cookie =
      options.cookie === undefined ? this.cookies.a : options.cookie;
    return this.clients[options.instance ?? 0].request(
      'POST',
      `/workshops/${workshopId}/reservations`,
      {
        cookie: cookie ?? undefined,
        headers:
          options.key === undefined ? {} : { 'Idempotency-Key': options.key },
        body: options.body === undefined ? { quantity: 1 } : options.body,
      },
    );
  }

  async close(): Promise<void> {
    const signOuts = await Promise.allSettled(
      Object.values(this.cookies)
        .filter(Boolean)
        .map(async (cookie) => {
          const reply = await this.clients[0].request(
            'POST',
            '/auth/sign-out',
            { cookie },
          );
          if (reply.status !== 204)
            throw new Error(`Test sign-out failed: ${reply.status}`);
        }),
    );
    this.cookies.a = this.cookies.b = '';
    const results = await Promise.allSettled(
      this.apps.splice(0).map((app) => app.close()),
    );
    if (!this.owner.ended) await this.owner.end();
    const failures = [...signOuts, ...results].filter(
      (result) => result.status === 'rejected',
    );
    if (failures.length)
      throw new AggregateError(failures.map((result) => result.reason));
  }
}
