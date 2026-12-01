import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { parseEnv } from 'node:util';
import { configPaths, createLocalConfig } from './lib/local-config.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'seatlab-config-'));
  for (const app of ['api', 'web']) mkdirSync(join(root, 'apps', app), { recursive: true });
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('generated runtime and migration credentials match their database roles', (t) => {
  const root = fixture(t);
  assert.equal(createLocalConfig(root, { port: 55432, test: true }), true);
  const env = (path) => parseEnv(readFileSync(join(root, path), 'utf8'));
  const database = env('.env');
  assert.equal(new URL(env('apps/api/.env').DATABASE_URL).password, database.SEATLAB_APP_PASSWORD);
  assert.equal(
    new URL(env('apps/api/.env.migration').MIGRATION_DATABASE_URL).password,
    database.SEATLAB_MIGRATOR_PASSWORD,
  );
  assert.equal(new URL(env('apps/api/.env').DATABASE_URL).port, '55432');
  assert.equal(env('apps/api/.env').NODE_ENV, 'test');
  const accounts = env('apps/api/.env.auth-seed');
  const secrets = [
    database.POSTGRES_ADMIN_PASSWORD,
    database.SEATLAB_MIGRATOR_PASSWORD,
    database.SEATLAB_APP_PASSWORD,
    accounts.SEED_CUSTOMER_A_PASSWORD,
    accounts.SEED_CUSTOMER_B_PASSWORD,
  ];
  assert.equal(new Set(secrets).size, 5);
  assert.ok(secrets.every((secret) => /^[a-f0-9]{64}$/.test(secret)));
});

test('repeated setup preserves all existing credentials', (t) => {
  const root = fixture(t);
  createLocalConfig(root);
  const before = configPaths.map((path) => readFileSync(join(root, path), 'utf8'));
  assert.equal(createLocalConfig(root), false);
  assert.deepEqual(
    configPaths.map((path) => readFileSync(join(root, path), 'utf8')),
    before,
  );
});

test('partial configuration fails without overwriting a file', (t) => {
  const root = fixture(t);
  writeFileSync(join(root, '.env'), 'EXISTING_CONFIGURATION=true\n');
  assert.throws(() => createLocalConfig(root), /Partial configuration/);
  assert.equal(readFileSync(join(root, '.env'), 'utf8'), 'EXISTING_CONFIGURATION=true\n');
});

test('a concurrent setup cannot claim the same workspace', (t) => {
  const root = fixture(t);
  writeFileSync(join(root, '.seatlab-setup.lock'), '');
  assert.throws(() => createLocalConfig(root), { code: 'EEXIST' });
});

test('a late filesystem failure removes created files and releases the setup lock', (t) => {
  const root = fixture(t);
  const webDirectory = join(root, 'apps', 'web');
  rmSync(webDirectory, { recursive: true });

  assert.throws(() => createLocalConfig(root), { code: 'ENOENT' });
  for (const path of configPaths) assert.equal(existsSync(join(root, path)), false);
  assert.equal(existsSync(join(root, '.seatlab-setup.lock')), false);

  mkdirSync(webDirectory);
  assert.equal(createLocalConfig(root), true);
});
