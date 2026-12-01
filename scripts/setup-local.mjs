import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createLocalConfig } from './lib/local-config.mjs';

try {
  const { values } = parseArgs({
    options: {
      port: { type: 'string', default: '5432' },
      test: { type: 'boolean', default: false },
    },
  });
  const created = createLocalConfig(resolve(import.meta.dirname, '..'), {
    port: Number(values.port),
    test: values.test,
    onSecret:
      process.env.GITHUB_ACTIONS === 'true'
        ? (secret) => console.log(`::add-mask::${secret}`)
        : undefined,
  });
  console.log(
    created
      ? 'Created local environment files with unique credentials.'
      : 'Configuration already exists. No files changed.',
  );
  console.log('Account passwords are in apps/api/.env.auth-seed. Keep this file private.');
  console.log('Next: pnpm db:setup');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Local setup failed.');
  process.exitCode = 1;
}
