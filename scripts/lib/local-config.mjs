import { randomBytes } from 'node:crypto';
import { closeSync, existsSync, openSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const configPaths = [
  '.env',
  'apps/api/.env',
  'apps/api/.env.migration',
  'apps/api/.env.auth-seed',
  'apps/web/.env.local',
];

export function createLocalConfig(root, { port = 5432, test = false, onSecret = () => {} } = {}) {
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('Database port must be an integer between 1024 and 65535.');
  }
  const present = configPaths.filter((path) => existsSync(join(root, path)));
  if (present.length === configPaths.length) return false;
  if (present.length > 0) {
    throw new Error(
      'Partial configuration exists. Restore the missing files; no secrets were changed.',
    );
  }

  // An exclusive lock prevents two setup processes from generating different credentials.
  const lockPath = join(root, '.seatlab-setup.lock');
  const lock = openSync(lockPath, 'wx', 0o600);
  const created = [];
  try {
    const secrets = Array.from({ length: 5 }, () => randomBytes(32).toString('hex'));
    const [admin, migrator, app, customerA, customerB] = secrets;
    for (const secret of secrets) onSecret(secret);
    const mode = test ? 'test' : 'development';
    const origin = 'WEB_ORIGIN=http://127.0.0.1:3000';
    const contents = [
      [
        `POSTGRES_PORT=${port}`,
        `POSTGRES_ADMIN_PASSWORD=${admin}`,
        `SEATLAB_MIGRATOR_PASSWORD=${migrator}`,
        `SEATLAB_APP_PASSWORD=${app}`,
      ],
      [
        `DATABASE_URL=postgresql://seatlab_app:${app}@127.0.0.1:${port}/seatlab`,
        `NODE_ENV=${mode}`,
        origin,
      ],
      [
        `MIGRATION_DATABASE_URL=postgresql://seatlab_migrator:${migrator}@127.0.0.1:${port}/seatlab`,
      ],
      [
        `NODE_ENV=${mode}`,
        `SEED_CUSTOMER_A_PASSWORD=${customerA}`,
        `SEED_CUSTOMER_B_PASSWORD=${customerB}`,
      ],
      ['API_BASE_URL=http://127.0.0.1:3001', origin],
    ];
    for (const [index, path] of configPaths.entries()) {
      const target = join(root, path);
      const file = openSync(target, 'wx', 0o600);
      created.push(target);
      try {
        writeFileSync(file, `${contents[index].join('\n')}\n`);
      } finally {
        closeSync(file);
      }
    }
    return true;
  } catch (error) {
    // Remove only files created by this invocation. Existing configuration is never overwritten.
    for (const path of created) unlinkSync(path);
    throw error;
  } finally {
    closeSync(lock);
    unlinkSync(lockPath);
  }
}
