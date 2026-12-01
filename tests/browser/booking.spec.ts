import { test as base, expect, type Page } from '@playwright/test';
import { createBookingFixture, type BookingFixture } from './booking-fixture.js';

const test = base.extend<{ booking: BookingFixture }>({
  booking: async ({}, use) => {
    const fixture = await createBookingFixture();
    try {
      await use(fixture);
    } finally {
      await fixture.cleanup();
    }
  },
});

// Authentication payloads and cookies must not be retained in trace archives.
test.use({ trace: 'off' });

async function signIn(page: Page, booking: BookingFixture) {
  await page.goto('/login');
  await page.getByLabel('Email address', { exact: true }).fill(booking.email);
  await page.getByLabel('Password', { exact: true }).fill(booking.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/workshops$/);
  await page.goto(`/workshops/${booking.workshopId}`);
  await expect(page.getByLabel('Number of seats')).toBeVisible();
}

function confirmation(page: Page) {
  return page.getByRole('status').filter({ hasText: 'Your seats are reserved' });
}

test('a visitor signs in, reserves seats, recovers after reload and signs out', async ({
  page,
  context,
  booking,
}) => {
  await page.goto(`/workshops/${booking.workshopId}`);
  await expect(page.getByRole('heading', { name: booking.title })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Sign in to reserve seats', exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Number of seats')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sign in to reserve seats', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page, booking);

  const session = (await context.cookies()).find((cookie) => cookie.name.endsWith('seatlab.sid'));
  expect(Boolean(session?.httpOnly && session.sameSite === 'Lax')).toBe(true);
  await page.getByLabel('Number of seats').fill('2');
  await page.getByRole('button', { name: 'Reserve seats', exact: true }).click();
  await expect(confirmation(page)).toBeVisible();
  const receiptId = await confirmation(page).locator('code').innerText();
  await expect
    .poll(() => booking.state())
    .toEqual({ available: 1, reservations: 1, quantity: 2, receipts: 1, sessions: 1 });

  await page.reload();
  await page.getByRole('button', { name: 'Check reservation result', exact: true }).click();
  await expect(confirmation(page)).toContainText('Your previous result was recovered.');
  await expect(confirmation(page).locator('code')).toHaveText(receiptId);
  await expect
    .poll(() => booking.state())
    .toMatchObject({ available: 1, reservations: 1, quantity: 2, receipts: 1 });

  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect.poll(async () => (await booking.state()).sessions).toBe(0);
  expect((await context.cookies()).some((cookie) => cookie.name.endsWith('seatlab.sid'))).toBe(
    false,
  );
});

test('a committed reservation survives a lost response without taking more seats', async ({
  page,
  booking,
}) => {
  await signIn(page, booking);
  let dropResponse = true;
  await page.route(`**/workshops/${booking.workshopId}`, async (route) => {
    const request = route.request();
    if (dropResponse && request.method() === 'POST' && request.headers()['next-action']) {
      dropResponse = false;
      await route.fetch();
      // The server completed the mutation; the browser never receives its response.
      await route.abort('connectionreset');
      return;
    }
    await route.continue();
  });
  await page.getByLabel('Number of seats').fill('1');
  await page.getByRole('button', { name: 'Reserve seats', exact: true }).click();
  await expect(
    page.getByText('Your reservation needs a status check', { exact: true }),
  ).toBeVisible();
  await expect
    .poll(() => booking.state())
    .toMatchObject({ available: 2, reservations: 1, quantity: 1, receipts: 1 });
  await page.getByRole('button', { name: 'Check reservation result', exact: true }).click();
  await expect(confirmation(page)).toContainText('Your previous result was recovered.');
  await expect
    .poll(() => booking.state())
    .toMatchObject({ available: 2, reservations: 1, quantity: 1, receipts: 1 });
});
