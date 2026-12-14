# Validación — Spec 010 · Validaciones de formularios

**Date:** 2026-12-14

## Verificación ejecutada

Comandos de `AGENTS.md`, sobre el árbol de trabajo (T0 a T15 y las tres primeras
casillas del cierre aplicadas, sin commitear T7 a T15; segunda corrida tras añadir
los tests de RF-6 y RF-18 y la documentación):

| Comando                      | Resultado                   |
| ---------------------------- | --------------------------- |
| `php artisan test`           | 298 pasan (1570 aserciones) |
| `pnpm exec playwright test`  | 302 pasan (8,4 min)         |
| `vendor/bin/pint --test`     | pasa                        |
| `vendor/bin/phpstan analyse` | sin errores                 |

Ninguna aserción existente se eliminó: la única línea retirada de los tests es la
de `ServiceWorkerTest`, que pasó de esperar `v8` a esperar `v9` (RF-33).

## Recorrido RF por RF

Archivos de e2e: **LV** = `tests/e2e/list-validation.spec.js`, **HOME** =
`tests/e2e/home.spec.js`, **DM** = `tests/e2e/dark-mode.spec.js`.

| RF    | Resumen                                                             | Verificación                                                                                                                                                                  | Resultado |
| ----- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-1  | Error en línea con el primer mensaje del servidor                   | LV: 422 de renombrar, moneda, presupuesto real, alta (precio real), fila nombre/precio                                                                                        | PASS      |
| RF-2  | Campo expuesto como inválido                                        | LV y HOME: `aria-invalid="true"` en cada estado con error                                                                                                                     | PASS      |
| RF-3  | Error asociado al campo                                             | LV y HOME: `aria-describedby` al id del error (`rename-error`, `#item-error-*`, `list-name-error`…)                                                                           | PASS      |
| RF-4  | Editar quita error y estado inválido                                | LV: «typing clears…» en renombrar, moneda, presupuesto, alta, fila nombre y precio; HOME: vacío limpia al escribir                                                            | PASS      |
| RF-5  | Cerrar o cancelar quita el error                                    | LV: «closing the editor removes the error», «cancelling removes it», Escape en fila nombre y precio                                                                           | PASS      |
| RF-6  | Un rechazo nuevo reemplaza el mensaje                               | LV: «a new rejection of the same field replaces the previous message» (dos 422 con mensajes distintos); falla solo si se rompen a la vez el borrado previo y `setFieldErrors` | PASS      |
| RF-7  | El aviso global se conserva junto al error en línea                 | LV: presupuesto real (inline = texto global), precio de fila real, «global notice compatibility»                                                                              | PASS      |
| RF-8  | 422 sin campo → solo aviso global                                   | LV: fila nombre/cantidad y fila precio con `errors.items`                                                                                                                     | PASS      |
| RF-9  | El error en línea no es región viva                                 | Pest `ListPageTest` («marks the forms novalidate…»): sin `role` en los `<p>` de error y un único `role="alert"`; LV: `p[role="alert"]` con un solo resultado                  | PASS      |
| RF-10 | Envío explícito mueve el foco al primer error                       | LV: «Enter with a rejected value moves focus…», «with several errors the first field in screen order…»                                                                        | PASS      |
| RF-11 | El error queda visible                                              | LV: «a row error enters the viewport at 375x500» (viewport corto emulado)                                                                                                     | PASS      |
| RF-12 | Renombrar vacío: error y sin petición                               | LV: «an empty name shows the inline error, sends nothing…» (rename)                                                                                                           | PASS      |
| RF-13 | Moneda vacía: error y sin petición                                  | LV: «an empty currency shows the inline error, sends nothing…»                                                                                                                | PASS      |
| RF-14 | Alta con nombre vacío: error y sin petición                         | LV: «new item › an empty name shows the inline error…»                                                                                                                        | PASS      |
| RF-15 | Nombre de fila vacío: editor abierto, error, sin petición           | LV: «an empty name keeps the editor open with the inline error and sends nothing»                                                                                             | PASS      |
| RF-16 | Vacío detectado: solo error en línea, sin aviso global              | LV: los cuatro tests de vacío comprueban `p.bg-red-50` oculto                                                                                                                 | PASS      |
| RF-17 | Sin burbuja nativa                                                  | LV: `validationMessage` vacío y `noValidate` en renombrar, moneda y alta; Pest: `novalidate` en los tres formularios                                                          | PASS      |
| RF-18 | Cantidad o precio vacíos en la fila se borran sin error             | LV: «emptying the price clears it without an error» y «emptying the quantity clears it without an error»; mutación que no envía la cantidad vacía falla                       | PASS      |
| RF-19 | 422 con campo en la fila: editor abierto con lo escrito             | LV: «a 422 naming a field keeps the editor and the draft…», precio real                                                                                                       | PASS      |
| RF-20 | Con error solo Enter envía, no salir del campo                      | LV: «blur does not resend while an error shows…», «blur does not resend, Enter does…»; mutación de la guarda falla                                                            | PASS      |
| RF-21 | Escape restaura el valor guardado y quita el error                  | LV: «…Escape restores the saved value…» (nombre) y «Escape restores the saved price…»                                                                                         | PASS      |
| RF-22 | Un sync conserva editor, borrador y error                           | LV: «a sync that changes the item keeps the editor, the draft and the error»                                                                                                  | PASS      |
| RF-23 | Un ítem borrado desde otro dispositivo quita editor y error         | LV: «a sync that deletes the item removes the editor and its error» (también comprueba `fieldErrors` vacío); mutación de la poda falla                                        | PASS      |
| RF-24 | Borrador y error independientes por editor                          | LV: «two rows keep independent drafts and errors at the same time»                                                                                                            | PASS      |
| RF-25 | 422 sin campo en la fila: se cierra y solo aviso global             | LV: igual que RF-8                                                                                                                                                            | PASS      |
| RF-26 | El editor de nombre tiene nombre accesible                          | LV: «the name editor has an accessible name» (`getByLabel('Nombre de Leche')`)                                                                                                | PASS      |
| RF-27 | Sin segunda escritura mientras una va en vuelo                      | LV «in-flight writes»: cinco tests (renombrar, moneda, presupuesto, alta, editores de la fila); mutación de `guarded` falla los cinco                                         | PASS      |
| RF-28 | Alta con 422: cada mensaje junto a su campo y valores conservados   | LV: «a bad price from the real server…», «a simulated 422 with name and price…»                                                                                               | PASS      |
| RF-29 | Renombrar, moneda y presupuesto con 422: editor abierto y error     | LV: los tres tests de 422 de esos formularios                                                                                                                                 | PASS      |
| RF-30 | Home: 422 con `name` muestra el mensaje del servidor                | HOME: «a 422 with errors.name shows the server message inline…»                                                                                                               | PASS      |
| RF-31 | Home: nombre vacío como alerta vinculada al campo                   | HOME: «an empty name is an alert linked to the field and marks it invalid»                                                                                                    | PASS      |
| RF-32 | Home: 429, red y 5xx conservan su mensaje sin marcar el campo       | HOME: tres tests («429», «network failure», «500»); mutación de `invalid` falla el del 500                                                                                    | PASS      |
| RF-33 | La home nueva sale del shell cacheado                               | Pest `ServiceWorkerTest`: `CACHE_VERSION = 'v9'`                                                                                                                              | PASS      |
| RF-34 | Contrato, reglas, mensajes y códigos de la API intactos             | Los tests de Form Requests y de controladores no se modificaron y pasan (Pest 298); `lang/es` sin cambios                                                                     | PASS      |
| RF-35 | El aviso global conserva texto y aspecto                            | LV: «a field 422 keeps the global notice text and look…» (texto exacto y `bg-red-50`)                                                                                         | PASS      |
| RF-36 | Contraste ≥ 4.5:1 y controles ≥ 44 px                               | DM: 36 tests de axe con cada error visible; mutación del color del error falla en claro y en oscuro. Los 44 px no tienen una aserción propia en estos estados                 | PASS      |
| RF-37 | Sin violaciones de axe a 375 y 1280 px, en claro y oscuro           | DM «axe with inline field errors in light / dark»: 9 estados × 2 anchos × 2 temas                                                                                             | PASS      |
| RF-38 | Salir del campo no mueve el foco; el error queda visible y asociado | LV: «a rejection after leaving the row editor…» (precio) y «…the name editor…» (nombre); mutación falla ambos                                                                 | PASS      |

## RF sin verificación asociada

Ninguno. Los dos que faltaban en la primera corrida (RF-6 y la cantidad vacía de
RF-18) ahora tienen test y su mutación lo hace fallar.

## Criterios de finalización

- [x] **RF-1 a RF-38 verificados con Playwright y Pest.** Los 38 con evidencia
      (tabla anterior); `CACHE_VERSION` nueva en `ServiceWorkerTest`.
- [x] **Prueba de mutación.** Romper `aria-describedby`, dejar que `commitEdit`
      cierre antes de la respuesta y enfocar tras un `focusout` (precio y nombre
      de la fila) hacen fallar su e2e, y quedan revertidas.
- [x] **Suites en verde, ninguna aserción eliminada, axe a 375 y 1280 px en claro
      y oscuro con cada error visible.** Pest 298, Playwright 302, Pint y PHPStan
      sin errores.
- [x] **`AGENTS.md` y `docs/ui-guidelines.md` documentan la convención.** Bloque
      «Errores en línea de formulario» en `AGENTS.md` (ids reservados, estado,
      asociación al campo, foco, `guarded`) y sección propia en
      `docs/ui-guidelines.md` con la fila de color.
- [x] **Versión 1.9.0 en `CHANGELOG.md` y roadmap en «Hecho ✅».** Entrada
      «Añadido» bajo `[Sin publicar]` (1.9.0) y feature movida a «Hecho ✅» por
      esta validación.

## Veredicto

**Spec cumplida.** Los 38 requisitos tienen verificación y pasan; las cuatro
suites están en verde y los criterios de finalización están cerrados.

## Notes

- RF-11 se verificó con un viewport corto emulado (375×500), no con el teclado en
  pantalla de un teléfono real.
- RF-36: la verificación de contraste es de axe y de la mutación del color; los
  44 px de los controles no se midieron en los estados con error.
- RF-6 se garantiza por dos mecanismos redundantes (borrado previo en cada envío y
  reasignación en `setFieldErrors`); el test solo falla si se rompen ambos.
- El árbol tenía T7 a T15 sin commitear en el momento de validar.

## Updated files

- `docs/roadmap.md`: «Validaciones de formularios» pasa de «Siguiente 🔜» a
  «Hecho ✅».
- `docs/schema.md`: sin cambios; la feature no toca migraciones ni modelos
  (`database/` y `app/Models/` sin diferencias), así que no se refrescó.
