import { afterEach, beforeEach, describe } from 'vitest';
import { createAuthHarness } from './auth-harness.js';
import type { AuthHarness } from './auth-harness.js';
import { registerActivityCases } from './activity-cases.js';
import { registerCsrfCases } from './csrf-cases.js';
import { registerExpiryCases } from './expiry-cases.js';
import { registerSessionCases } from './session-cases.js';
import { registerThrottleCases } from './throttle-cases.js';

describe('Authentication: sessions and browser boundaries', () => {
  let harness: AuthHarness | undefined;
  beforeEach(async () => {
    harness = undefined;
    harness = await createAuthHarness();
  }, 20_000);
  afterEach(async () => {
    await harness?.close();
    harness = undefined;
  });

  const current = () => {
    if (!harness) throw new Error('Auth test harness is not ready');
    return harness;
  };
  // Fresh app, account and throttle storage per case; existing seeds are retained.
  registerSessionCases(current);
  registerActivityCases(current);
  registerExpiryCases(current);
  registerCsrfCases(current);
  registerThrottleCases(current);
});
