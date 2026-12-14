# Tasks — Spec 010

Tareas de <30 min, ordenadas por dependencia. Cada una: sus RF, un checkbox
y una línea "Done when:" verificable. Derivadas de `plan.md`; los RF salen de
`spec.md`.

**Reglas que atraviesan todo el bloque:**

- **Puerta de tarea** (salvo donde la tarea diga lo contrario): sobre `HEAD`
  limpio de la tarea anterior, `php artisan test`, `pnpm exec playwright test`,
  `vendor/bin/pint --test` y `vendor/bin/phpstan analyse` en verde. Un e2e
  existente solo se edita si la tarea lo autoriza y nunca se elimina una aserción.
- **El error en línea no es un aviso**: sin `role`, sin `aria-live` y sin la clase
  `bg-red-50` (salvo `role="alert"` en la home, RF-31). Cada uno lleva su `id`.
- **Ids y fondos reservados intactos** (`AGENTS.md`): `#budget-input`,
  `#currency-chip`, `.bg-amber-50`, `.bg-green-50`, etc. No se renombra ni se
  quita una clase clara; todo elemento nuevo lleva su `dark:` desde el principio.
- **Sin JS/CSS inline en Blade**: la lógica va a `resources/js/list/validation.js`
  y a `list.js`, el estado solo en `list.js`.
- **El servidor decide la validez**: el cliente solo comprueba «vacío» y muestra
  `errors.<campo>[0]`; sin reglas duplicadas de precio, presupuesto ni longitud.
- Las mutaciones de las tareas se revierten tras comprobar que el test falla;
  nunca quedan en el árbol.

## Base

- [x] T0. Baseline: correr `php artisan test`, `pnpm exec playwright test`,
      `vendor/bin/pint --test` y `vendor/bin/phpstan analyse` sin cambios y
      anotar los conteos.
      Done when: los cuatro pasan y los conteos quedan registrados en esta
      tarea (Pest: 294 esperado; Playwright: 221 esperado).

## Núcleo

- [x] T1. Fragmento `resources/js/list/validation.js` con `validationMixin()`
      (`fieldError`, `setFieldErrors`, `clearFieldError`, `clearItemErrors`,
      `rejectWithFields`, `guarded`, `hasItemError`) y el helper puro
      `fieldMessages(errors, map)`; el estado `fieldErrors` e `inFlight` en
      `list.js`, unido con `compose()`. Sin cambios visibles. (RF-1, RF-6, RF-27)
      Done when: `pnpm run build` compila, `grep validationMixin resources/js/list.js`
      lo muestra en `compose()`, y la suite completa sigue en verde sin tocar ningún e2e.
- [x] T2. Pieza `resources/views/components/field-error.blade.php`: `<p>` con
      `x-show`/`x-text` sobre `fieldError(KEY)`, `text-red-600 dark:text-red-400`,
      prop `alert` literal (solo ese caso lleva `role="alert"`). (RF-9, RF-36)
      Done when: un test de Pest la renderiza y comprueba `x-show`/`x-text`,
      que por defecto no hay `role` ni `bg-red-50`, que con `alert` hay
      `role="alert"` y que un `alert` desconocido lanza excepción (como el resto
      de piezas 008).

## Formularios de la cabecera

- [x] T3. Renombrar la lista: `novalidate`, `flex-wrap` y `<x-field-error>`
      (`#rename-error`) en `list.blade.php`; `::aria-invalid`/`::aria-describedby`
      en `#rename-input`; `x-on:input` y un `$watch` de `editingName` que limpian
      el error; `renameList` con error propio ante vacío (sin petición) y errores
      en línea ante 422. (RF-1 a RF-6, RF-12, RF-16, RF-17, RF-29)
      Done when: `list-validation.spec.js` (nuevo) pasa con: vacío →
      «Escribe un nombre para la lista.» sin `POST`/`PATCH` y sin burbuja nativa;
      un 422 simulado con `errors.name` → mensaje del servidor, editor abierto,
      `aria-invalid="true"` y `aria-describedby="rename-error"`; escribir o cerrar
      lo limpia; y la suite completa en verde.
- [x] T4. Moneda: lo mismo que T3 con `#currency-input` y `#currency-error`, y
      «Escribe una moneda.». (RF-1 a RF-6, RF-13, RF-16, RF-17, RF-29)
      Done when: su e2e pasa (vacío sin petición, 422 simulado con
      `errors.currency` en línea, limpieza) y la suite completa en verde.
- [x] T5. Presupuesto: `#budget-error`, asociación `aria`, limpieza y el 422 real
      del servidor («mucho» o «-5») en línea con el aviso global conservado. Se
      autoriza ajustar `list-budget.spec.js:71-87` solo donde dependa de que el
      mensaje salga únicamente arriba. (RF-1 a RF-6, RF-7, RF-29)
      Done when: un e2e con el servidor real comprueba el mensaje de
      `lang/es/validation.php` en línea y el mismo texto en `p.bg-red-50`
      (aviso global), con el editor abierto; y la suite completa en verde.

## Alta de ítem

- [x] T6. Alta: `novalidate`, `#new-item-error`, `#new-quantity-error`,
      `#new-price-error` y `#added-by-error` fuera de las filas; `aria` sumado a
      los atributos del combobox sin quitar ninguno; nombre vacío con
      «Escribe el nombre del ítem.» sin petición; un 422 pone cada mensaje junto a
      su campo y conserva lo escrito. (RF-1 a RF-6, RF-14, RF-16, RF-17, RF-28)
      Done when: su e2e comprueba vacío sin `POST` ni burbuja, precio malo del
      servidor real junto al campo `price` con el valor conservado, un 422
      simulado con `name` y `price` a la vez, y que `aria-controls`,
      `aria-expanded` y `aria-activedescendant` siguen presentes; suite en verde.

## Editores de la fila

- [ ] T7. Nombre y cantidad de la fila: `commitEdit` deja el editor abierto hasta
      el éxito, nombre vacío con «El nombre no puede quedar vacío.» sin petición,
      422 con campo → error en línea con borrador conservado, 422 sin campo →
      cierra y solo el aviso global; contenedor de errores en la fila 3 del grid;
      `id` y `<label>` del nombre; `commitEditOnFocusOut` no envía mientras haya
      error; `cancelEdit` (Escape) restaura y limpia; errores por ítem
      independientes. (RF-1 a RF-5, RF-8, RF-15, RF-16, RF-19 a RF-21, RF-24, RF-25, RF-26)
      Done when: el e2e comprueba cada caso (vacío, 422 simulado, blur sin envío,
      Enter reenvía, Escape restaura, dos filas con errores a la vez, nombre
      accesible con `getByLabel`), y la suite completa en verde.
- [ ] T8. Precio de la fila: `commitEditPrice` cierra solo al éxito, 422 real
      («mucho») en línea con el editor abierto y el borrador, `commitPriceOnFocusOut`
      no envía con error, Escape restaura, y precio vacío sigue borrándolo sin
      error. Se autoriza ajustar `list-price.spec.js:142-152` solo en lo que
      dependa de que el editor cierre. (RF-1 a RF-5, RF-18 a RF-21, RF-24, RF-25)
      Done when: el e2e comprueba el 422 real en línea, el aviso global con su
      texto, el borrador conservado y que vaciar el precio lo borra sin error;
      suite en verde.

## Sincronización, foco y envíos

- [ ] T9. Sync: `polling.js` poda `fieldErrors` de ítems que ya no existen y
      conserva editor, borrador y error de un ítem que cambia. (RF-22, RF-23)
      Done when: dos e2e: un sync con cambios en un ítem con error mantiene editor,
      borrador y error; un sync que lo borra o limpia quita el editor y su error;
      suite en verde.
- [ ] T10. Foco y visibilidad: `focusFirstError` y un parámetro `explicit` en los
      métodos de escritura (Enter y botón → `true`, `focusout` → `false`), con
      `scrollIntoView({ block: 'nearest' })` del error. (RF-10, RF-11, RF-38)
      Done when: el e2e comprueba que tras Enter el foco va al primer campo con
      error, que tras un `focusout` rechazado el foco no se mueve del control
      destino, y que el error entra en el viewport en 375×500 px; suite en verde.
- [ ] T11. Envío en vuelo: `guarded` aplicado a renombrar, moneda, presupuesto,
      alta y los editores de la fila. (RF-27)
      Done when: un e2e que pulsa Enter dos veces seguidas con la respuesta
      retardada registra una sola petición por formulario; suite en verde.

## Home y shell

- [ ] T12. Home: `home.js` con `invalid`, `errors.name[0]` del 422 y mensajes
      actuales para 429, red y 5xx; `home.blade.php` con `::aria-invalid`,
      `::aria-describedby` y `<x-field-error alert id="list-name-error">`.
      (RF-30, RF-31, RF-32)
      Done when: `home.spec.js` comprueba nombre vacío con `role="alert"` y
      `aria-invalid`, un 422 simulado con `errors.name` en línea, y que 429, red y
      500 no marcan `aria-invalid`; suite en verde.
- [ ] T13. Shell: `CACHE_VERSION` a `v9` en `public/sw.js` y el test
      `ServiceWorkerTest` actualizado. (RF-33)
      Done when: `php artisan test --filter=ServiceWorkerTest` pasa con `v9`.

## Regresión y accesibilidad

- [ ] T14. Compatibilidad: el aviso global conserva texto y aspecto con un 422 de
      campo y es el único anuncio de la lista; los textos de `lang/es` y los
      códigos de la API no cambian; un test de marcado en Pest comprueba
      `novalidate` en renombrar, moneda y alta, los `id` de los errores y que el
      error en línea no lleva `role`. (RF-7, RF-8, RF-9, RF-17, RF-34, RF-35)
      Done when: Pest pasa con el test nuevo, un e2e comprueba que
      `#list-app p[role="alert"]` tiene una sola coincidencia con un error en
      línea visible, y los tests de Form Requests existentes no cambian.
- [ ] T15. axe: en `dark-mode.spec.js`, cada campo con error visible, en claro y
      en oscuro, a 375 y 1280 px; fila de color en `docs/ui-guidelines.md` para
      el error de campo. (RF-36, RF-37)
      Done when: axe sin violaciones en cada estado y la suite en verde.

## Cierre de la feature

- [ ] Suite completa en verde sin cambios pendientes: `php artisan test`,
      `pnpm exec playwright test`, `vendor/bin/pint --test` y
      `vendor/bin/phpstan analyse`, con los conteos registrados.
- [ ] Pruebas de mutación del bloque: romper el `aria-describedby` de un campo,
      dejar que `commitEdit` cierre antes de la respuesta y enfocar tras un
      `focusout` hacen fallar su e2e y quedan revertidas.
- [ ] Validación SDD: ejecutar `/sdd:validate` para generar `validation.md`,
      recorrer RF-1 a RF-38 y emitir el veredicto.
- [ ] `docs/roadmap.md`: mover la feature de «Siguiente 🔜»/backlog a «Hecho ✅»
      con enlace a la carpeta (lo hace `/sdd:validate`).
- [ ] `AGENTS.md`: documentar el error en línea (ids reservados `#rename-error`,
      `#currency-error`, `#budget-error`, `#new-item-error`, `#new-quantity-error`,
      `#new-price-error`, `#added-by-error`, `#item-error-*`, `#list-name-error`)
      y actualizar «la próxima feature es `010`» a `011`.
- [ ] `CHANGELOG.md`: entrada de los errores en línea en `[Sin publicar]` (1.9.0).

## Cobertura RF → tarea

| RF                  | Tareas                      |
| ------------------- | --------------------------- |
| RF-1                | T1, T3, T4, T5, T6, T7, T8  |
| RF-2, RF-3          | T3, T4, T5, T6, T7, T8, T12 |
| RF-4                | T3, T4, T5, T6, T7, T8      |
| RF-5                | T3, T4, T5, T6, T7, T8      |
| RF-6                | T1, T3, T4, T5, T6          |
| RF-7                | T5, T14                     |
| RF-8                | T7, T14                     |
| RF-9                | T2, T14                     |
| RF-10, RF-11, RF-38 | T10                         |
| RF-12               | T3                          |
| RF-13               | T4                          |
| RF-14               | T6                          |
| RF-15               | T7                          |
| RF-16               | T3, T4, T6, T7              |
| RF-17               | T3, T4, T6, T14             |
| RF-18               | T8                          |
| RF-19, RF-20, RF-21 | T7, T8                      |
| RF-22, RF-23        | T9                          |
| RF-24, RF-25        | T7, T8                      |
| RF-26               | T7                          |
| RF-27               | T1, T11                     |
| RF-28               | T6                          |
| RF-29               | T3, T4, T5                  |
| RF-30, RF-31, RF-32 | T12                         |
| RF-33               | T13                         |
| RF-34, RF-35        | T14                         |
| RF-36               | T2, T15                     |
| RF-37               | T15                         |
