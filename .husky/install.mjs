import { existsSync } from 'node:fs';

if (
  process.env.HUSKY === '0' ||
  process.env.CI ||
  process.env.NODE_ENV === 'production' ||
  !existsSync('.git')
) {
  process.exit(0);
}
const husky = (await import('husky')).default;
const result = husky();
if (result) {
  console.error(result);
  process.exitCode = 1;
}
