const { test, expect } = require('@playwright/test');

test('login sem cadastro, cadastro, criar em um clique, foto, logout e novo login', async ({ page, context }) => {
  const email = `journey-${Date.now()}@example.test`;
  const password = 'Teste@123456';
  const errors = [];
  const apiRequests = [];
  page.on('request', request => {
    const url = new URL(request.url());
    if (/\/(users|pages)(\/|$)/.test(url.pathname) && request.resourceType() === 'fetch') {
      apiRequests.push(url);
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' && /Invariant failed|hydration|Unhandled/i.test(message.text())) errors.push(message.text());
  });
  await page.goto('/login');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  const denied = page.waitForResponse(r => r.url().endsWith('/users/login') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  expect((await denied).status()).toBe(404);
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/signup');
  await page.getByLabel('Nome', { exact: true }).fill('Usuario de Teste');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/pages$/);
  expect(apiRequests.some(url => url.pathname === '/api/users/signup')).toBe(true);
  expect(apiRequests.every(url => url.origin === new URL(page.url()).origin && url.pathname.startsWith('/api/'))).toBe(true);
  // API indisponivel: mostrar erro e permitir uma nova tentativa sem sair da lista.
  await page.route('**/pages', route => route.request().method() === 'POST' ? route.abort() : route.continue());
  await page.getByRole('button', { name: 'Criar página' }).click();
  await expect(page.getByRole('button', { name: 'Criar página' })).toBeEnabled();
  await expect(page).toHaveURL(/\/pages$/);
  await page.unroute('**/pages');
  const created = page.waitForResponse(r => r.url().endsWith('/pages') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Criar página' }).click();
  const body = await (await created).json();
  expect(body.creator).toBeTruthy();
  expect(body.blocks[0]._id).toMatch(/^[a-f0-9]{24}$/);
  await expect(page).toHaveURL(new RegExp(`/p/${body.pageId}$`));
  await expect(page.locator('[contenteditable="true"]').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Minhas páginas' })).toBeVisible();
  await page.goto('/account');
  await page.getByLabel('Escolher foto de perfil').setInputFiles({
    name: 'avatar.png', mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64'),
  });
  await page.getByRole('button', { name: /Salvar/ }).click();
  await expect(page.locator('header img[alt="Foto de perfil"]')).toBeVisible();
  await page.reload();
  await expect(page.locator('header img[alt="Foto de perfil"]')).toBeVisible();
  await page.screenshot({ path: '../test-results/account.png', fullPage: true });
  await page.getByRole('link', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).filter(c => c.name === 'token')).toHaveLength(0);
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/pages$/);
  await page.getByRole('button', { name: 'Criar página' }).click();
  await expect(page).toHaveURL(/\/p\//);
  expect(apiRequests.every(url => url.origin === new URL(page.url()).origin && url.pathname.startsWith('/api/'))).toBe(true);
  expect(errors).toEqual([]);
});

test('cookie invalido nao bloqueia login, cadastro ou logout', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('main img')).toHaveCount(0);
  await page.screenshot({ path: '../test-results/home.png', fullPage: true });
  await context.addCookies([{ name: 'token', value: 'expired-or-invalid', domain: 'localhost', path: '/', httpOnly: true }]);
  await page.goto('/login');
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await page.goto('/signup');
  await expect(page.getByRole('button', { name: 'Criar conta', exact: true })).toBeVisible();
  await page.goto('/logout');
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).filter(c => c.name === 'token')).toHaveLength(0);
});
