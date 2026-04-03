const { test, expect } = require('@playwright/test');

const BASE_URL = 'https://phishnix-dashboard.onrender.com';
const API_URL = 'https://phishnix-qi4t.onrender.com';
const TEST_EMAIL = 'test@example.com';
const TEST_PASSWORD = 'Password123';

test('API health check', async ({ request }) => {
  const response = await request.get(`${API_URL}/api/health`);
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.status).toBe('running');
  expect(data.database).toBe('connected');
});

test('Register new user', async ({ request }) => {
  const response = await request.post(`${API_URL}/api/auth/register`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD, name: 'Playwright Test' }
  });
  expect([201, 409]).toContain(response.status());
});

test('Login with valid credentials', async ({ request }) => {
  const response = await request.post(`${API_URL}/api/auth/login`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD }
  });
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.access_token).toBeTruthy();
});

test('Scan a phishing URL', async ({ request }) => {
  const loginRes = await request.post(`${API_URL}/api/auth/login`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD }
  });
  const { access_token } = await loginRes.json();
  const response = await request.post(`${API_URL}/api/scan`, {
    headers: { Authorization: `Bearer ${access_token}` },
    data: { url: 'http://paypal-secure-login.tk/verify' }
  });
  expect(response.status()).toBe(200);
  const data = await response.json();
  expect(data.score).toBeGreaterThan(0);
});

test('Dashboard login page loads', async ({ page }) => {
  await page.goto(`${BASE_URL}/login`);
  await expect(page).toHaveTitle(/PhishNix/);
  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
});

test('Full login flow', async ({ page }) => {
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[type="email"]', TEST_EMAIL);
  await page.fill('input[type="password"]', TEST_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(`${BASE_URL}/dashboard`, { timeout: 15000 });
  await expect(page).toHaveURL(/dashboard/);
});

test('Scan history endpoint works', async ({ request }) => {
  const loginRes = await request.post(`${API_URL}/api/auth/login`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD }
  });
  const { access_token } = await loginRes.json();
  const response = await request.get(`${API_URL}/api/history`, {
    headers: { Authorization: `Bearer ${access_token}` }
  });
  expect(response.status()).toBe(200);
});

test('Stats endpoint works', async ({ request }) => {
  const loginRes = await request.post(`${API_URL}/api/auth/login`, {
    data: { email: TEST_EMAIL, password: TEST_PASSWORD }
  });
  const { access_token } = await loginRes.json();
  const response = await request.get(`${API_URL}/api/stats`, {
    headers: { Authorization: `Bearer ${access_token}` }
  });
  expect(response.status()).toBe(200);
});