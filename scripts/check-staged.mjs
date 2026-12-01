import { execFileSync } from 'node:child_process';

const paths = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean);
const credentialFile = /(^|\/)\.env($|\.)|\.(pem|p12|pfx|key)$/i;
const privateKey = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/;
const accessToken = /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})\b/;
const rejected = [];

for (const path of paths) {
  if (credentialFile.test(path) && !path.endsWith('.example')) {
    rejected.push(`${path}: private configuration must stay untracked`);
    continue;
  }
  const content = execFileSync('git', ['show', `:${path}`], {
    maxBuffer: 10 * 1024 * 1024,
  }).toString('utf8');
  if (privateKey.test(content) || accessToken.test(content)) {
    rejected.push(`${path}: possible private key or access token`);
  }
}

if (rejected.length) {
  console.error(rejected.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked ${paths.length} staged files for private configuration.`);
}
