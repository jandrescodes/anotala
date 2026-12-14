import { expect, test } from '@playwright/test';

// Errores de formulario en línea de la vista de lista: el mensaje sale junto al
// campo, vinculado por aria, y un envío vacío no llega al servidor.

async function newList(request) {
    const { slug } = await (await request.post('/api/lists', { data: { name: 'Validaciones' } })).json();

    return slug;
}

async function open(page, slug) {
    await page.goto(`/l/${slug}`);
    await expect(page.locator('#client-item-list')).toBeVisible();
}

async function openEditor(page, entry, field) {
    await page.click('#list-menu-button');
    await page.click(`#list-menu >> text=${entry}`);
    await expect(page.locator(field)).toBeVisible();
}

function trackWrites(page) {
    const writes = [];
    page.on('request', (req) => {
        if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method())) {
            writes.push(`${req.method()} ${new URL(req.url()).pathname}`);
        }
    });

    return writes;
}

test.describe('rename list', () => {
    test('an empty name shows the inline error, sends nothing and shows no native bubble', async ({ page, request }) => {
        await open(page, await newList(request));
        const writes = trackWrites(page);
        await openEditor(page, 'Renombrar', '#rename-input');

        await page.fill('#rename-input', '   ');
        await page.press('#rename-input', 'Enter');

        await expect(page.locator('#rename-error')).toHaveText('Escribe un nombre para la lista.');
        await expect(page.locator('#rename-error')).toBeVisible();
        await expect(page.locator('#rename-input')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#rename-input')).toHaveAttribute('aria-describedby', 'rename-error');
        await expect(page.locator('#rename-input')).toBeVisible();
        expect(await page.locator('#rename-input').evaluate((el) => el.validationMessage)).toBe('');
        expect(await page.locator('#rename-input').evaluate((el) => el.form.noValidate)).toBe(true);
        expect(writes).toEqual([]);
        await expect(page.locator('#list-app p.bg-red-50')).toBeHidden();
    });

    test('typing clears the error and the invalid state', async ({ page, request }) => {
        await open(page, await newList(request));
        await openEditor(page, 'Renombrar', '#rename-input');
        await page.fill('#rename-input', '');
        await page.press('#rename-input', 'Enter');
        await expect(page.locator('#rename-error')).toBeVisible();

        await page.type('#rename-input', 'Casa');

        await expect(page.locator('#rename-error')).toBeHidden();
        await expect(page.locator('#rename-input')).not.toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#rename-input')).not.toHaveAttribute('aria-describedby', /.+/);
    });

    test('closing the editor removes the error', async ({ page, request }) => {
        await open(page, await newList(request));
        await openEditor(page, 'Renombrar', '#rename-input');
        await page.fill('#rename-input', '');
        await page.press('#rename-input', 'Enter');
        await expect(page.locator('#rename-error')).toBeVisible();

        await page.press('#rename-input', 'Escape');
        await openEditor(page, 'Renombrar', '#rename-input');

        await expect(page.locator('#rename-error')).toBeHidden();
    });

    test('a 422 with errors.name shows the server message inline and keeps the editor open', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        await page.route(`**/api/lists/${slug}`, (route) => {
            if (route.request().method() !== 'PATCH') {
                return route.continue();
            }

            return route.fulfill({
                status: 422,
                contentType: 'application/json',
                body: JSON.stringify({ message: 'x', errors: { name: ['El nombre es demasiado largo.'] } }),
            });
        });
        await openEditor(page, 'Renombrar', '#rename-input');

        await page.fill('#rename-input', 'Otro nombre');
        await page.press('#rename-input', 'Enter');

        await expect(page.locator('#rename-error')).toHaveText('El nombre es demasiado largo.');
        await expect(page.locator('#rename-input')).toBeVisible();
        await expect(page.locator('#rename-input')).toHaveValue('Otro nombre');
        await expect(page.locator('#rename-input')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#rename-input')).toHaveAttribute('aria-describedby', 'rename-error');
        await expect(page.locator('#list-app p.bg-red-50')).toBeVisible();
    });
});

test.describe('currency', () => {
    test('an empty currency shows the inline error, sends nothing and shows no native bubble', async ({ page, request }) => {
        await open(page, await newList(request));
        const writes = trackWrites(page);
        await openEditor(page, 'Moneda', '#currency-input');

        await page.fill('#currency-input', '  ');
        await page.press('#currency-input', 'Enter');

        await expect(page.locator('#currency-error')).toHaveText('Escribe una moneda.');
        await expect(page.locator('#currency-input')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#currency-input')).toHaveAttribute('aria-describedby', 'currency-error');
        await expect(page.locator('#currency-input')).toBeVisible();
        expect(await page.locator('#currency-input').evaluate((el) => el.validationMessage)).toBe('');
        expect(await page.locator('#currency-input').evaluate((el) => el.form.noValidate)).toBe(true);
        expect(writes).toEqual([]);
        await expect(page.locator('#list-app p.bg-red-50')).toBeHidden();
    });

    test('typing clears the error and cancelling removes it', async ({ page, request }) => {
        await open(page, await newList(request));
        await openEditor(page, 'Moneda', '#currency-input');
        await page.fill('#currency-input', '');
        await page.press('#currency-input', 'Enter');
        await expect(page.locator('#currency-error')).toBeVisible();

        await page.type('#currency-input', 'US');
        await expect(page.locator('#currency-error')).toBeHidden();
        await expect(page.locator('#currency-input')).not.toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#currency-input')).not.toHaveAttribute('aria-describedby', /.+/);

        await page.fill('#currency-input', '');
        await page.press('#currency-input', 'Enter');
        await expect(page.locator('#currency-error')).toBeVisible();
        await page.click('#currency-input >> xpath=../button[normalize-space()="Cancelar"]');
        await openEditor(page, 'Moneda', '#currency-input');

        await expect(page.locator('#currency-error')).toBeHidden();
    });

    test('a 422 with errors.currency shows the server message inline and keeps the editor open', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        await page.route(`**/api/lists/${slug}`, (route) => {
            if (route.request().method() !== 'PATCH') {
                return route.continue();
            }

            return route.fulfill({
                status: 422,
                contentType: 'application/json',
                body: JSON.stringify({ message: 'x', errors: { currency: ['La moneda no es válida.'] } }),
            });
        });
        await openEditor(page, 'Moneda', '#currency-input');

        await page.fill('#currency-input', 'USD');
        await page.press('#currency-input', 'Enter');

        await expect(page.locator('#currency-error')).toHaveText('La moneda no es válida.');
        await expect(page.locator('#currency-input')).toHaveValue('USD');
        await expect(page.locator('#currency-input')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#currency-input')).toHaveAttribute('aria-describedby', 'currency-error');
        await expect(page.locator('#list-app p.bg-red-50')).toBeVisible();
    });
});

test.describe('budget', () => {
    async function saveBudget(page, value) {
        await page.fill('#budget-input', value);
        await page.press('#budget-input', 'Enter');
    }

    test('the real 422 shows the Spanish message inline and in the global notice with the editor open', async ({ page, request }) => {
        await open(page, await newList(request));
        await openEditor(page, 'Presupuesto', '#budget-input');

        for (const value of ['mucho', '-5']) {
            await saveBudget(page, value);

            const inline = page.locator('#budget-error');
            await expect(inline).toBeVisible();
            await expect(inline).toContainText('presupuesto');
            const text = (await inline.textContent()).trim();
            await expect(page.locator('#list-app p.bg-red-50')).toHaveText(text);
            await expect(page.locator('#budget-input')).toBeVisible();
            await expect(page.locator('#budget-input')).toHaveValue(value);
            await expect(page.locator('#budget-input')).toHaveAttribute('aria-invalid', 'true');
            await expect(page.locator('#budget-input')).toHaveAttribute('aria-describedby', 'budget-error');
        }
    });

    test('typing clears the error and cancelling removes it', async ({ page, request }) => {
        await open(page, await newList(request));
        await openEditor(page, 'Presupuesto', '#budget-input');
        await saveBudget(page, 'mucho');
        await expect(page.locator('#budget-error')).toBeVisible();

        await page.type('#budget-input', '1');
        await expect(page.locator('#budget-error')).toBeHidden();
        await expect(page.locator('#budget-input')).not.toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#budget-input')).not.toHaveAttribute('aria-describedby', /.+/);

        await saveBudget(page, 'mucho');
        await expect(page.locator('#budget-error')).toBeVisible();
        await page.click('#budget-input >> xpath=../button[normalize-space()="Cancelar"]');
        await openEditor(page, 'Presupuesto', '#budget-input');

        await expect(page.locator('#budget-error')).toBeHidden();
    });
});

test.describe('new item', () => {
    test('an empty name shows the inline error, sends nothing and shows no native bubble', async ({ page, request }) => {
        await open(page, await newList(request));
        const writes = trackWrites(page);

        await page.fill('#new-item', '   ');
        await page.press('#new-item', 'Enter');

        await expect(page.locator('#new-item-error')).toHaveText('Escribe el nombre del ítem.');
        await expect(page.locator('#new-item-error')).toBeVisible();
        await expect(page.locator('#new-item')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#new-item')).toHaveAttribute('aria-describedby', 'new-item-error');
        expect(await page.locator('#new-item').evaluate((el) => el.validationMessage)).toBe('');
        expect(await page.locator('#new-item').evaluate((el) => el.form.noValidate)).toBe(true);
        expect(writes).toEqual([]);
        await expect(page.locator('#list-app p.bg-red-50')).toBeHidden();
    });

    test('typing clears the error', async ({ page, request }) => {
        await open(page, await newList(request));
        await page.press('#new-item', 'Enter');
        await expect(page.locator('#new-item-error')).toBeVisible();

        await page.type('#new-item', 'L');

        await expect(page.locator('#new-item-error')).toBeHidden();
        await expect(page.locator('#new-item')).not.toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#new-item')).not.toHaveAttribute('aria-describedby', /.+/);
    });

    test('a bad price from the real server shows next to the price and keeps the typed values', async ({ page, request }) => {
        await open(page, await newList(request));

        await page.fill('#new-item', 'Leche');
        await page.fill('#new-quantity', '2');
        await page.fill('#new-price', 'mucho');
        await page.press('#new-price', 'Enter');

        await expect(page.locator('#new-price-error')).toBeVisible();
        await expect(page.locator('#new-price')).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#new-price')).toHaveAttribute('aria-describedby', 'new-price-error');
        await expect(page.locator('#new-price')).toHaveValue('mucho');
        await expect(page.locator('#new-item')).toHaveValue('Leche');
        await expect(page.locator('#new-quantity')).toHaveValue('2');
        await expect(page.locator('#new-item-error')).toBeHidden();
        await expect(page.locator('#client-item-list [data-item-id]')).toHaveCount(0);

        await page.type('#new-price', '1');
        await expect(page.locator('#new-price-error')).toBeHidden();
    });

    test('a simulated 422 with name and price shows both messages and the combobox keeps its aria', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        await page.route(`**/api/lists/${slug}/items`, (route) => {
            if (route.request().method() !== 'POST') {
                return route.continue();
            }

            return route.fulfill({
                status: 422,
                contentType: 'application/json',
                body: JSON.stringify({
                    message: 'x',
                    errors: { name: ['Nombre inválido.'], price: ['Precio inválido.'], added_by: ['Autor inválido.'] },
                }),
            });
        });

        await page.fill('#new-item', 'Leche');
        await page.fill('#new-price', '3');
        await page.fill('#added-by', 'Ana');
        await page.press('#new-item', 'Enter');

        await expect(page.locator('#new-item-error')).toHaveText('Nombre inválido.');
        await expect(page.locator('#new-price-error')).toHaveText('Precio inválido.');
        await expect(page.locator('#added-by-error')).toHaveText('Autor inválido.');
        await expect(page.locator('#added-by')).toHaveAttribute('aria-describedby', 'added-by-error');
        await expect(page.locator('#new-item')).toHaveValue('Leche');
        await expect(page.locator('#new-price')).toHaveValue('3');

        const combobox = page.locator('#new-item');
        await expect(combobox).toHaveAttribute('aria-controls', 'name-suggestions');
        await expect(combobox).toHaveAttribute('aria-expanded', /.*/);
        expect(await combobox.evaluate((el) => el.hasAttribute('aria-activedescendant'))).toBe(false);
        await expect(combobox).toHaveAttribute('aria-autocomplete', 'list');
        await expect(combobox).toHaveAttribute('role', 'combobox');
    });
});
