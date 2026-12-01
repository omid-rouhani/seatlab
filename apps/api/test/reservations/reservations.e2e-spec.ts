import { afterAll, afterEach, beforeAll, describe } from 'vitest';
import { registerConcurrencyCases } from './concurrency-cases.js';
import { ReservationHarness } from './harness.js';
import { registerOutcomeCases } from './outcome-cases.js';
import { registerRollbackCases } from './rollback-cases.js';

describe('Reservations: HTTP and PostgreSQL across two independent API instances', () => {
  const harness = new ReservationHarness();
  beforeAll(() => harness.start(), 20_000);
  afterEach(() => harness.fixtures.cleanup());
  afterAll(() => harness.close());

  // Registered in one suite: fault injection and its cleanup run sequentially.
  registerConcurrencyCases(harness);
  registerOutcomeCases(harness);
  registerRollbackCases(harness);
});
