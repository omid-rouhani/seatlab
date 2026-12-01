import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';

// Use tracked files so local credentials and generated build outputs are never inspected.
const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const issues = [];
for (const file of files) {
  if (!existsSync(file)) continue;
  if (/(^|\/)\.env($|\.)/.test(file) && !file.endsWith('.example')) {
    issues.push(`${file}: environment secrets must not be tracked`);
    continue;
  }
  if (
    !['.md', '.ts', '.tsx', '.mjs', '.json', '.yaml', '.yml', '.sql', '.css'].includes(
      extname(file),
    )
  )
    continue;
  const content = readFileSync(file, 'utf8');
  if (/^(<{7} |={7}$|>{7} )/m.test(content)) issues.push(`${file}: unresolved merge marker`);
  if (content.includes('\r\n')) issues.push(`${file}: use LF line endings`);
  if (file.endsWith('.md')) {
    for (const match of content.matchAll(/\[[^\]]*\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
      const target = match[1].split('#')[0];
      if (!target || /^[a-z]+:/i.test(target)) continue;
      if (!existsSync(resolve(dirname(file), decodeURIComponent(target)))) {
        issues.push(`${file}: missing relative link ${target}`);
      }
    }
  }
}
if (issues.length) {
  console.error(issues.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Repository checks passed for ${files.length} tracked files.`);
}
