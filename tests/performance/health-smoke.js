import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:3001';

export const options = {
  vus: 1,
  duration: '20s',
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const response = http.get(`${baseUrl}/api/health`, { timeout: '3s' });
  let body;
  try {
    body = response.json();
  } catch {
    body = null;
  }

  check(response, {
    'HTTP status is 200': (result) => result.status === 200,
    'health payload matches': () => body?.status === 'ok' && body?.service === 'seatlab-api',
  });
  sleep(0.5);
}
