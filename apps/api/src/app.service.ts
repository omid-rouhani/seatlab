import { Injectable } from '@nestjs/common';
import type { HealthResponse } from './types/health-response.type.js';

@Injectable()
export class AppService {
  getHealth(): HealthResponse {
    return {
      status: 'ok',
      service: 'seatlab-api',
    };
  }
}
