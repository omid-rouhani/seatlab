import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { AuthClient } from './auth-client.js';
import { AuthFixtures } from './auth-fixtures.js';
import type { TestAccount } from './auth-fixtures.js';
import { readAuthTestConfig } from './auth-test-config.js';

export interface AuthHarness {
  app: INestApplication;
  client: AuthClient;
  fixtures: AuthFixtures;
  account: TestAccount;
  close(): Promise<void>;
}

export type CurrentHarness = () => AuthHarness;

export async function createAuthHarness(): Promise<AuthHarness> {
  const config = readAuthTestConfig();
  const owner = new Pool({
    connectionString: config.ownerUrl,
    application_name: 'seatlab-auth-tests',
    max: 3,
    connectionTimeoutMillis: 2_000,
    statement_timeout: 5_000,
  });
  const fixtures = new AuthFixtures(owner);
  let app: INestApplication | undefined;
  const close = async () => {
    try {
      if (app) await app.close();
    } finally {
      try {
        await fixtures.cleanup();
      } finally {
        await owner.end();
      }
    }
  };
  try {
    const account = await fixtures.account(config.customers.a);
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    app.useLogger(false);
    configureApp(app);
    await app.listen(0, '127.0.0.1');
    return {
      app,
      account,
      fixtures,
      close,
      client: new AuthClient(await app.getUrl(), config.origin),
    };
  } catch (error) {
    await close();
    throw error;
  }
}
