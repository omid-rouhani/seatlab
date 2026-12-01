const retryableCodes = new Set(['55P03', '57014', '40001', '40P01']);

export function isRetryableDatabaseError(error: unknown): boolean {
  let current = error;
  // Drizzle wraps driver errors in cause. A bound also stops cyclic cause chains.
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== 'object' || current === null) return false;
    if ('code' in current && typeof current.code === 'string') {
      if (retryableCodes.has(current.code)) return true;
    }
    current = 'cause' in current ? current.cause : undefined;
  }
  return false;
}
