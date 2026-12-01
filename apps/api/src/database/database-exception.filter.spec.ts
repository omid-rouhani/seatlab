import { inspect } from 'node:util';
import { HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { DatabaseExceptionFilter } from './database-exception.filter.js';

const fakeCredential = 'FAKE-credential-for-redaction-regression';

function wrappedError(code: string): Error {
  const cause = Object.assign(new Error(`Driver detail: ${fakeCredential}`), {
    code,
    detail: fakeCredential,
    parameters: [fakeCredential],
  });
  return new Error(`Failed query INSERT; params: ${fakeCredential}`, { cause });
}

function harness() {
  const adapterHost = new HttpAdapterHost();
  adapterHost.httpAdapter = new ExpressAdapter();
  const response = {
    headersSent: false,
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
    setHeader: vi.fn(),
    getHeader: vi.fn(),
  };
  // This unit test supplies only the HTTP hooks the filter and base class use.
  const host = {
    getArgByIndex: () => response,
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  const logger = vi
    .spyOn(Logger.prototype, 'error')
    .mockImplementation(() => {});
  return {
    filter: new DatabaseExceptionFilter(adapterHost),
    host,
    response,
    logger,
  };
}

afterEach(() => vi.restoreAllMocks());

describe('DatabaseExceptionFilter', () => {
  it('keeps wrapped driver credentials out of logs and the HTTP body', () => {
    const { filter, host, response, logger } = harness();

    filter.catch(wrappedError('23514'), host);

    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      message: 'Internal server error',
    });
    expect(logger).toHaveBeenCalledExactlyOnceWith(
      'Unhandled API request failure',
    );
    const observable = inspect({
      logs: logger.mock.calls,
      bodies: response.json.mock.calls,
    });
    expect(observable).not.toContain(fakeCredential);
    expect(observable).not.toContain('Failed query');
    expect(observable).not.toContain('Driver detail');
  });

  it('preserves an explicit HttpException body even with a wrapped database cause', () => {
    const { filter, host, response, logger } = harness();
    const body = {
      statusCode: 400,
      code: 'INVALID_INPUT',
      message: 'Input rejected',
    };

    filter.catch(
      new HttpException(body, 400, { cause: wrappedError('57014') }),
      host,
    );

    expect(response.status).toHaveBeenCalledWith(400);
    expect(response.json).toHaveBeenCalledWith(body);
    expect(logger).not.toHaveBeenCalled();
  });

  it.each(['55P03', '57014', '40001', '40P01'])(
    'preserves the retry contract for wrapped database error %s',
    (code) => {
      const { filter, host, response, logger } = harness();

      filter.catch(wrappedError(code), host);

      expect(response.status).toHaveBeenCalledWith(503);
      expect(response.setHeader).toHaveBeenCalledWith('Retry-After', '1');
      expect(response.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'no-store',
      );
      expect(response.json).toHaveBeenCalledWith(
        expect.objectContaining({
          statusCode: 503,
          code: 'DATABASE_BUSY',
        }),
      );
      expect(inspect(response.json.mock.calls)).not.toContain(fakeCredential);
      expect(logger).not.toHaveBeenCalled();
    },
  );
});
