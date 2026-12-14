import { expect, test } from '@playwright/test';

test('an empty name shows an inline error and sends no request', async ({ page }) => {
    let created = false;
    await page.route('**/api/lists', (route) => {
        created = true;
        return route.fallback();
    });
    await page.goto('/');

    const error = page.getByText('Escribe un nombre para la lista.');
    await page.getByRole('button', { name: 'Crear' }).click();
    await expect(error).toBeVisible();

    await page.fill('#list-name', '   ');
    await page.getByRole('button', { name: 'Crear' }).click();
    await expect(error).toBeVisible();

    await page.fill('#list-name', 'F');
    await expect(error).toBeHidden();
    expect(created).toBe(false);
    await expect(page.locator('#list-name')).toHaveAttribute('maxlength', '60');
});

const SERVER_MESSAGE = 'El nombre no es válido.';

test('an empty name is an alert linked to the field and marks it invalid', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Crear' }).click();

    const error = page.locator('#list-name-error');
    await expect(error).toHaveText('Escribe un nombre para la lista.');
    await expect(error).toHaveAttribute('role', 'alert');
    await expect(page.locator('#list-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#list-name')).toHaveAttribute('aria-describedby', 'list-name-error');

    await page.fill('#list-name', 'F');
    await expect(error).toBeHidden();
    await expect(page.locator('#list-name')).not.toHaveAttribute('aria-invalid', 'true');
});

test('a 422 with errors.name shows the server message inline and marks the field invalid', async ({ page }) => {
    await page.route('**/api/lists', (route) => route.request().method() === 'POST'
        ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'x', errors: { name: [SERVER_MESSAGE] } }) })
        : route.fallback());
    await page.goto('/');

    await page.fill('#list-name', 'Feria');
    await page.getByRole('button', { name: 'Crear' }).click();

    await expect(page.locator('#list-name-error')).toHaveText(SERVER_MESSAGE);
    await expect(page.locator('#list-name')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#list-name')).toHaveAttribute('aria-describedby', 'list-name-error');
});

for (const [label, handler, text] of [
    ['429', (route) => route.fulfill({ status: 429, headers: { 'Retry-After': '120' }, contentType: 'application/json', body: '{}' }), "Creaste demasiadas listas seguidas. Inténtalo de nuevo en 2 min."],
    ['network failure', (route) => route.abort(), 'Sin conexión. Inténtalo cuando vuelvas a tener red.'],
    ['500', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{}' }), 'No se pudo crear la lista. Revisa el nombre e inténtalo de nuevo.'],
]) {
    test(`a ${label} keeps its message and does not mark the field invalid`, async ({ page }) => {
        await page.route('**/api/lists', (route) => route.request().method() === 'POST' ? handler(route) : route.fallback());
        await page.goto('/');

        await page.fill('#list-name', 'Feria');
        await page.getByRole('button', { name: 'Crear' }).click();

        await expect(page.locator('#list-name-error')).toHaveText(text);
        await expect(page.locator('#list-name')).not.toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#list-name')).not.toHaveAttribute('aria-describedby', /.+/);
    });
}
