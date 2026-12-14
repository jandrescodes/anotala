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

test.describe('item row editor (name and quantity)', () => {
    async function listWithItems(request, names) {
        const slug = await newList(request);
        const ids = [];

        for (const name of names) {
            const item = await (await request.post(`/api/lists/${slug}/items`, { data: { name, quantity: '2' } })).json();
            ids.push(item.id);
        }

        return { slug, ids };
    }

    function rejectPatch(page, slug, errors) {
        return page.route(`**/api/lists/${slug}/items/*`, (route) => {
            if (route.request().method() !== 'PATCH') {
                return route.continue();
            }

            return route.fulfill({
                status: 422,
                contentType: 'application/json',
                body: JSON.stringify({ message: 'x', errors }),
            });
        });
    }

    function patches(page) {
        const bodies = [];
        page.on('request', (req) => {
            if (req.method() === 'PATCH') {
                bodies.push(req.postDataJSON());
            }
        });

        return bodies;
    }

    test('an empty name keeps the editor open with the inline error and sends nothing', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        const bodies = patches(page);

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await page.getByLabel('Nombre de Leche').fill('   ');
        await page.getByLabel('Nombre de Leche').press('Enter');

        await expect(page.locator(`#item-error-name-${ids[0]}`)).toHaveText('El nombre no puede quedar vacío.');
        await expect(page.locator(`#name-${ids[0]}`)).toBeVisible();
        await expect(page.locator(`#name-${ids[0]}`)).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator(`#name-${ids[0]}`)).toHaveAttribute('aria-describedby', `item-error-name-${ids[0]}`);
        await expect(page.locator(`#item-error-name-${ids[0]}`)).not.toHaveAttribute('role', /.+/);
        await expect(page.locator('#list-app p.bg-red-50')).toBeHidden();
        expect(bodies).toEqual([]);
    });

    test('a 422 naming a field keeps the editor and the draft; typing clears it; Enter resends', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        await rejectPatch(page, slug, { name: ['Nombre inválido.'] });

        await page.locator('#client-item-list li span[role="button"]').first().click();
        const name = page.getByLabel('Nombre de Leche');
        await name.fill('Leche entera');
        await name.press('Enter');

        await expect(page.locator(`#item-error-name-${ids[0]}`)).toHaveText('Nombre inválido.');
        await expect(name).toBeVisible();
        await expect(name).toHaveValue('Leche entera');
        await expect(name).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator('#list-app p.bg-red-50')).toBeVisible();

        await name.pressSequentially('!');
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toBeHidden();
        await expect(name).not.toHaveAttribute('aria-invalid', 'true');

        await page.unroute(`**/api/lists/${slug}/items/*`);
        await name.press('Enter');
        await expect(page.locator('#client-item-list li span[role="button"]').first()).toHaveText('Leche entera!');
        await expect(name).toBeHidden();
    });

    test('a 422 that names no field closes the editor and shows only the global notice', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        await rejectPatch(page, slug, { items: ['Límite alcanzado.'] });

        await page.locator('#client-item-list li span[role="button"]').first().click();
        const name = page.getByLabel('Nombre de Leche');
        await name.fill('Leche entera');
        await name.press('Enter');

        await expect(name).toBeHidden();
        await expect(page.locator('#list-app p.bg-red-50')).toBeVisible();
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toBeHidden();
    });

    test('blur does not resend while an error shows; Escape restores the saved value and clears the error', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        await rejectPatch(page, slug, { name: ['Nombre inválido.'] });
        const bodies = patches(page);

        const label = page.locator('#client-item-list li span[role="button"]').first();
        await label.click();
        const name = page.getByLabel('Nombre de Leche');
        await name.fill('Otro');
        await name.press('Enter');
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toBeVisible();
        expect(bodies).toHaveLength(1);

        await page.locator('#new-item').focus();
        await page.waitForTimeout(150);
        expect(bodies).toHaveLength(1);
        await expect(name).toBeVisible();
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toBeVisible();

        await name.focus();
        await name.press('Escape');
        await expect(name).toBeHidden();
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toBeHidden();
        await expect(label).toHaveText('Leche');

        await label.click();
        await expect(name).toHaveValue('Leche');
    });

    test('leaving the editor without an error still sends the draft', async ({ page, request }) => {
        const { slug } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        const bodies = patches(page);

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await page.getByLabel('Nombre de Leche', { exact: true }).fill('Otro');
        await page.locator('#new-item').focus();

        await expect(page.locator('#client-item-list li span[role="button"]').first()).toHaveText('Otro');
        expect(bodies).toEqual([{ name: 'Otro' }]);
    });

    test('two rows keep independent drafts and errors at the same time', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche', 'Pan']);
        await open(page, slug);
        await rejectPatch(page, slug, { quantity: ['Cantidad inválida.'] });

        const rows = page.locator('#client-item-list li[data-item-id]');
        await rows.nth(0).locator('.item-quantity').click();
        await page.locator(`#quantity-${ids[0]}`).fill('x');
        await page.locator(`#quantity-${ids[0]}`).press('Enter');
        await expect(page.locator(`#item-error-quantity-${ids[0]}`)).toHaveText('Cantidad inválida.');

        await rows.nth(1).locator('.item-quantity').click();
        await page.locator(`#quantity-${ids[1]}`).fill('y');
        await page.locator(`#quantity-${ids[1]}`).press('Enter');
        await expect(page.locator(`#item-error-quantity-${ids[1]}`)).toHaveText('Cantidad inválida.');

        await expect(page.locator(`#item-error-quantity-${ids[0]}`)).toBeVisible();
        await expect(page.locator(`#quantity-${ids[0]}`)).toHaveValue('x');
        await expect(page.locator(`#quantity-${ids[1]}`)).toHaveValue('y');

        await page.locator(`#quantity-${ids[1]}`).pressSequentially('z');
        await expect(page.locator(`#item-error-quantity-${ids[1]}`)).toBeHidden();
        await expect(page.locator(`#item-error-quantity-${ids[0]}`)).toBeVisible();
    });

    test('emptying the quantity clears it without an error', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        const bodies = patches(page);

        await page.locator('#client-item-list .item-quantity').click();
        await page.locator(`#quantity-${ids[0]}`).fill('');
        await page.locator(`#quantity-${ids[0]}`).press('Enter');

        await expect(page.locator(`#quantity-${ids[0]}`)).toBeHidden();
        await expect(page.locator('#client-item-list .item-quantity')).toBeHidden();
        await expect(page.locator(`#item-error-quantity-${ids[0]}`)).toBeHidden();
        await expect(page.locator('#list-app p.bg-red-50')).toBeHidden();
        expect(bodies).toEqual([{ quantity: '' }]);
    });

    test('a new rejection of the same field replaces the previous message', async ({ page, request }) => {
        const { slug, ids } = await listWithItems(request, ['Leche']);
        await open(page, slug);
        const messages = ['Primer mensaje.', 'Segundo mensaje.'];
        await page.route(`**/api/lists/${slug}/items/*`, (route) => route.request().method() === 'PATCH'
            ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'x', errors: { name: [messages.shift() ?? 'Otro.'] } }) })
            : route.continue());

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await page.locator(`#name-${ids[0]}`).fill('Primero');
        await page.locator(`#name-${ids[0]}`).press('Enter');
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toHaveText('Primer mensaje.');

        // Reenviar sin editar: el error sigue y Enter vuelve a enviar el mismo borrador.
        await page.locator(`#name-${ids[0]}`).press('Enter');
        await expect(page.locator(`#item-error-name-${ids[0]}`)).toHaveText('Segundo mensaje.');
        await expect(page.locator(`#name-${ids[0]}`)).toHaveValue('Primero');
    });

    test('the name editor has an accessible name', async ({ page, request }) => {
        const { slug } = await listWithItems(request, ['Leche']);
        await open(page, slug);

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await expect(page.getByLabel('Nombre de Leche', { exact: true })).toBeVisible();
    });
});

test.describe('item row editor (price)', () => {
    async function pricedItem(request) {
        const slug = await newList(request);
        const item = await (await request.post(`/api/lists/${slug}/items`, { data: { name: 'Pan', price: '12.50' } })).json();

        return { slug, id: item.id };
    }

    test('the real 422 shows the server message inline and in the global notice, keeping editor and draft', async ({ page, request }) => {
        const { slug, id } = await pricedItem(request);
        await open(page, slug);

        await page.locator('button.item-price').click();
        await page.locator(`#price-${id}`).fill('mucho');
        await page.locator(`#price-${id}`).press('Enter');

        const message = 'El precio debe ser un número de hasta 8 dígitos y 2 decimales, por ejemplo 12,50.';
        await expect(page.locator(`#item-error-price-${id}`)).toHaveText(message);
        await expect(page.locator('#list-app p.bg-red-50')).toContainText('No se pudo guardar el precio.');
        await expect(page.locator(`#price-${id}`)).toBeVisible();
        await expect(page.locator(`#price-${id}`)).toHaveValue('mucho');
        await expect(page.locator(`#price-${id}`)).toHaveAttribute('aria-invalid', 'true');
        await expect(page.locator(`#price-${id}`)).toHaveAttribute('aria-describedby', `item-error-price-${id}`);
    });

    test('blur does not resend, Enter does, and typing clears the error', async ({ page, request }) => {
        const { slug, id } = await pricedItem(request);
        await open(page, slug);
        const bodies = [];
        page.on('request', (req) => {
            if (req.method() === 'PATCH') {
                bodies.push(req.postDataJSON());
            }
        });

        await page.locator('button.item-price').click();
        await page.locator(`#price-${id}`).fill('mucho');
        await page.locator(`#price-${id}`).press('Enter');
        await expect(page.locator(`#item-error-price-${id}`)).toBeVisible();
        expect(bodies).toHaveLength(1);

        await page.locator('#new-item').focus();
        await page.waitForTimeout(150);
        expect(bodies).toHaveLength(1);
        await expect(page.locator(`#price-${id}`)).toBeVisible();

        await page.locator(`#price-${id}`).fill('15');
        await expect(page.locator(`#item-error-price-${id}`)).toBeHidden();
        await page.locator(`#price-${id}`).press('Enter');
        await expect(page.locator('button.item-price')).toHaveText('15,00');
        await expect(page.locator(`#price-${id}`)).toBeHidden();
    });

    test('Escape restores the saved price and clears the error', async ({ page, request }) => {
        const { slug, id } = await pricedItem(request);
        await open(page, slug);

        await page.locator('button.item-price').click();
        await page.locator(`#price-${id}`).fill('mucho');
        await page.locator(`#price-${id}`).press('Enter');
        await expect(page.locator(`#item-error-price-${id}`)).toBeVisible();

        await page.locator(`#price-${id}`).focus();
        await page.locator(`#price-${id}`).press('Escape');
        await expect(page.locator(`#price-${id}`)).toBeHidden();
        await expect(page.locator(`#item-error-price-${id}`)).toBeHidden();
        await expect(page.locator('button.item-price')).toHaveText('12,50');

        await page.locator('button.item-price').click();
        await expect(page.locator(`#price-${id}`)).toHaveValue('12,50');
    });

    test('emptying the price clears it without an error', async ({ page, request }) => {
        const { slug, id } = await pricedItem(request);
        await open(page, slug);

        await page.locator('button.item-price').click();
        await page.locator(`#price-${id}`).fill('');
        await page.locator(`#price-${id}`).press('Enter');

        await expect(page.locator(`#price-${id}`)).toBeHidden();
        await expect(page.locator('button.item-price')).toBeHidden();
        await expect(page.locator(`#item-error-price-${id}`)).toBeHidden();
        await expect(page.locator('#list-app p.bg-red-50')).toBeHidden();
    });

    test('a 422 naming no field closes the editor and shows only the global notice', async ({ page, request }) => {
        const { slug, id } = await pricedItem(request);
        await open(page, slug);
        await page.route(`**/api/lists/${slug}/items/*`, (route) => route.request().method() === 'PATCH'
            ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'x', errors: { items: ['Límite.'] } }) })
            : route.continue());

        await page.locator('button.item-price').click();
        await page.locator(`#price-${id}`).fill('15');
        await page.locator(`#price-${id}`).press('Enter');

        await expect(page.locator(`#price-${id}`)).toBeHidden();
        await expect(page.locator('#list-app p.bg-red-50')).toBeVisible();
        await expect(page.locator(`#item-error-price-${id}`)).toBeHidden();
    });
});

test.describe('item row editor and sync', () => {
    const fieldErrors = (page) => page.evaluate(() => window.Alpine.$data(document.querySelector('#list-app')).fieldErrors);

    async function openWithRejectedName(browser, request) {
        const slug = await newList(request);
        const item = await (await request.post(`/api/lists/${slug}/items`, { data: { name: 'Leche', quantity: '2' } })).json();
        const page = await (await browser.newContext()).newPage();
        await open(page, slug);
        await page.route(`**/api/lists/${slug}/items/*`, (route) => route.request().method() === 'PATCH'
            ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'x', errors: { name: ['Nombre inválido.'] } }) })
            : route.continue());

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await page.locator(`#name-${item.id}`).fill('Borrador');
        await page.locator(`#name-${item.id}`).press('Enter');
        await expect(page.locator(`#item-error-name-${item.id}`)).toBeVisible();

        return { slug, id: item.id, page };
    }

    test('a sync that changes the item keeps the editor, the draft and the error', async ({ browser, request }) => {
        const { slug, id, page } = await openWithRejectedName(browser, request);

        await request.patch(`/api/lists/${slug}/items/${id}`, { data: { is_purchased: true } });
        await expect(page.locator(`#client-item-list li[data-item-id="${id}"]`)).toHaveClass(/text-gray-500/, { timeout: 10000 });

        await expect(page.locator(`#name-${id}`)).toBeVisible();
        await expect(page.locator(`#name-${id}`)).toHaveValue('Borrador');
        await expect(page.locator(`#item-error-name-${id}`)).toHaveText('Nombre inválido.');
        expect(Object.keys(await fieldErrors(page))).toEqual([`item:${id}:name`]);
    });

    test('a sync that deletes the item removes the editor and its error', async ({ browser, request }) => {
        const { slug, id, page } = await openWithRejectedName(browser, request);

        await request.delete(`/api/lists/${slug}/items/${id}`);
        await expect(page.locator(`#client-item-list li[data-item-id="${id}"]`)).toHaveCount(0, { timeout: 10000 });

        await expect(page.locator(`#name-${id}`)).toHaveCount(0);
        expect(await fieldErrors(page)).toEqual({});
    });
});

test.describe('focus and visibility of inline errors', () => {
    test('Enter with a rejected value moves focus to the first field with an error', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);

        await page.fill('#new-item', 'Leche');
        await page.fill('#new-quantity', '2');
        await page.fill('#new-price', 'mucho');
        await page.press('#new-price', 'Enter');

        await expect(page.locator('#new-price-error')).toBeVisible();
        await expect(page.locator('#new-price')).toBeFocused();
    });

    test('with several errors the first field in screen order gets the focus', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        await page.route(`**/api/lists/${slug}/items`, (route) => route.request().method() === 'POST'
            ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'x', errors: { price: ['P.'], name: ['N.'] } }) })
            : route.continue());

        await page.fill('#new-item', 'Leche');
        await page.fill('#new-price', '3');
        await page.click('button[type="submit"]:has-text("Agregar")');

        await expect(page.locator('#new-item-error')).toBeVisible();
        await expect(page.locator('#new-item')).toBeFocused();
    });

    test('a rejection after leaving the row editor does not move the focus', async ({ page, request }) => {
        const slug = await newList(request);
        const item = await (await request.post(`/api/lists/${slug}/items`, { data: { name: 'Pan', price: '12.50' } })).json();
        await open(page, slug);

        await page.locator('button.item-price').click();
        await page.locator(`#price-${item.id}`).fill('mucho');
        await page.locator('#new-item').focus();

        await expect(page.locator(`#item-error-price-${item.id}`)).toBeVisible();
        await expect(page.locator('#new-item')).toBeFocused();
    });

    test('a rejection after leaving the name editor does not move the focus', async ({ page, request }) => {
        const slug = await newList(request);
        const item = await (await request.post(`/api/lists/${slug}/items`, { data: { name: 'Pan' } })).json();
        await open(page, slug);
        await page.route(`**/api/lists/${slug}/items/*`, (route) => route.request().method() === 'PATCH'
            ? route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({ message: 'x', errors: { name: ['Nombre inválido.'] } }) })
            : route.continue());

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await page.locator(`#name-${item.id}`).fill('Pan integral');
        await page.locator('#new-item').focus();

        await expect(page.locator(`#item-error-name-${item.id}`)).toHaveText('Nombre inválido.');
        await expect(page.locator('#new-item')).toBeFocused();
    });

    test('a row error enters the viewport at 375x500', async ({ page, request }) => {
        await page.setViewportSize({ width: 375, height: 500 });
        const slug = await newList(request);
        let last;

        for (let i = 1; i <= 14; i++) {
            last = await (await request.post(`/api/lists/${slug}/items`, { data: { name: `Ítem ${i}` } })).json();
        }

        await open(page, slug);
        const row = page.locator(`#client-item-list li[data-item-id="${last.id}"]`);
        await row.scrollIntoViewIfNeeded();
        await row.locator('span[role="button"]').first().click();
        await page.locator(`#name-${last.id}`).fill('   ');
        await page.locator(`#name-${last.id}`).press('Enter');

        const error = page.locator(`#item-error-name-${last.id}`);
        await expect(error).toBeVisible();
        await expect(error).toBeInViewport();
    });
});

test.describe('in-flight writes', () => {
    // Retrasa la respuesta para que el segundo Enter llegue con el primero en vuelo.
    async function delayWrites(page, pattern, method, counter) {
        await page.route(pattern, async (route) => {
            if (route.request().method() !== method) {
                return route.continue();
            }

            counter.n += 1;
            await new Promise((resolve) => setTimeout(resolve, 600));

            return route.continue();
        });
    }

    test('rename list: two quick Enters send one request', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        const count = { n: 0 };
        await delayWrites(page, `**/api/lists/${slug}`, 'PATCH', count);
        await openEditor(page, 'Renombrar', '#rename-input');

        await page.fill('#rename-input', 'Nuevo nombre');
        await page.press('#rename-input', 'Enter');
        await page.press('#rename-input', 'Enter');
        await expect(page.locator('#rename-input')).toBeHidden();

        expect(count.n).toBe(1);
    });

    test('currency: two quick Enters send one request', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        const count = { n: 0 };
        await delayWrites(page, `**/api/lists/${slug}`, 'PATCH', count);
        await page.click('#list-menu-button');
        await page.click('#currency-chip');
        await expect(page.locator('#currency-input')).toBeVisible();

        await page.fill('#currency-input', 'US$');
        await page.press('#currency-input', 'Enter');
        await page.press('#currency-input', 'Enter');
        await expect(page.locator('#currency-input')).toBeHidden();

        expect(count.n).toBe(1);
    });

    test('budget: two quick Enters send one request', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        const count = { n: 0 };
        await delayWrites(page, `**/api/lists/${slug}`, 'PATCH', count);
        await page.click('#list-menu-button');
        await page.click('#list-menu >> text=Presupuesto');
        await expect(page.locator('#budget-input')).toBeVisible();

        await page.fill('#budget-input', '150');
        await page.press('#budget-input', 'Enter');
        await page.press('#budget-input', 'Enter');
        await expect(page.locator('#budget-input')).toBeHidden();

        expect(count.n).toBe(1);
    });

    test('new item: two quick Enters send one request', async ({ page, request }) => {
        const slug = await newList(request);
        await open(page, slug);
        const count = { n: 0 };
        await delayWrites(page, `**/api/lists/${slug}/items`, 'POST', count);

        await page.fill('#new-item', 'Leche');
        await page.press('#new-item', 'Enter');
        await page.press('#new-item', 'Enter');
        await expect(page.locator('#client-item-list li[data-item-id]')).toHaveCount(1);
        await page.waitForTimeout(800);

        expect(count.n).toBe(1);
    });

    test('row editors: two quick Enters send one request each', async ({ page, request }) => {
        const slug = await newList(request);
        const item = await (await request.post(`/api/lists/${slug}/items`, { data: { name: 'Pan', price: '12.50' } })).json();
        await open(page, slug);
        const count = { n: 0 };
        await delayWrites(page, `**/api/lists/${slug}/items/*`, 'PATCH', count);

        await page.locator('#client-item-list li span[role="button"]').first().click();
        await page.locator(`#name-${item.id}`).fill('Pan integral');
        await page.locator(`#name-${item.id}`).press('Enter');
        await page.locator(`#name-${item.id}`).press('Enter');
        await expect(page.locator(`#name-${item.id}`)).toBeHidden();
        expect(count.n).toBe(1);

        await page.locator('button.item-price').click();
        await page.locator(`#price-${item.id}`).fill('15');
        await page.locator(`#price-${item.id}`).press('Enter');
        await page.locator(`#price-${item.id}`).press('Enter');
        await expect(page.locator(`#price-${item.id}`)).toBeHidden();
        expect(count.n).toBe(2);
    });
});

test.describe('global notice compatibility', () => {
    test('a field 422 keeps the global notice text and look and it is the only alert of the list', async ({ page, request }) => {
        await open(page, await newList(request));

        await page.fill('#new-item', 'Leche');
        await page.fill('#new-price', 'mucho');
        await page.press('#new-price', 'Enter');

        await expect(page.locator('#new-price-error')).toBeVisible();
        const alerts = page.locator('#list-app p[role="alert"]');
        await expect(alerts).toHaveCount(1);
        await expect(alerts).toHaveText('No se pudo agregar el ítem. Revisa el nombre, la cantidad, el precio o el límite de la lista.');
        await expect(alerts).toHaveClass(/bg-red-50/);
        await expect(page.locator('#new-price-error')).not.toHaveAttribute('role', /.+/);
    });
});
