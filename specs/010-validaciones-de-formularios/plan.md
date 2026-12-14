# Plan técnico — Spec 010

## Estado de partida del repo

`main` en `275ade4` (CI verde), `[Sin publicar]` = 1.9.0. Baseline verificado hoy:
**294 Pest** y **221 Playwright** en verde. Lo que condiciona el plan:

- Los errores de escritura de la vista de lista son un único `error` (string) en
  `list.js:36`, pintado por el aviso `<x-notice tone="red" role="alert">`
  (`list.blade.php:14`). `request()` ya guarda el cuerpo del 422 en `e.errors`
  (`list.js:170`); solo el presupuesto lo usa (`list.js:597-599`).
- Los cuatro formularios de la lista (renombrar, moneda, presupuesto, alta de
  ítem) están en `list.blade.php:63-78`, `:124-140`, `:143-157` y `:217-260`.
  Renombrar, moneda y alta llevan `required` y **no** `novalidate` (burbuja
  nativa). La home ya lleva `novalidate` (`home.blade.php:20`).
- Los editores de la fila cierran antes de la petición: `item.editing = false`
  (`list.js:315`) y `item.editingPrice = false` (`list.js:369`). El nombre
  vacío «se conserva en silencio» (`list.js:319-323`); el alta con nombre vacío
  hace `return` (`list.js:220`); renombrar y moneda vacíos cierran el editor
  (`list.js:513`, `:537`).
- El sync reemplaza cada ítem con `normalize(raw)` y solo conserva `editing`,
  `editingPrice` y sus borradores (`polling.js:110-127`): un estado guardado
  sobre el objeto del ítem se perdería.
- La home guarda todo en un solo `error` (`home.js:32-60`) y pinta un `<p>` sin
  `id` ni rol (`home.blade.php:25`); un 422 y un 500 dan el mismo texto
  genérico (`home.js:53-55`).
- `/` está en el shell cache-first (`public/sw.js`, `CACHE_VERSION = 'v8'`):
  tocar `home.blade.php` obliga a subirla.
- Fragmentos: el estado vive solo en `list.js` y cada tema nuevo es un
  `resources/js/list/<tema>.js` con `xMixin()` unido por `compose()`
  (`AGENTS.md`). `list.js` ya tiene 721 líneas.
- Locators e2e que **no** deben coincidir con el error en línea:
  `#list-app p[role="alert"]` (`list-memory`, `list-offline`, `list-polling`,
  `list-share`, `list-throttle`, `list-weekly`) y `#list-app p.bg-red-50`
  (`list-budget:79,85,266`, `list-price:150`, `list-order:128`,
  `dark-mode:294`).
- Sin cambios de servidor: los Form Requests, `lang/es/validation.php` y las
  respuestas 422 ya son la fuente del mensaje (RF-34).

## Estructura de módulos

| Pieza                                                                            | Responsabilidad                                                                                                                                            |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resources/js/list/validation.js` (nuevo)                                        | `validationMixin()`: errores por campo, guarda de envío en vuelo, foco y visibilidad del error. Helper puro `fieldMessages()`.                             |
| `resources/js/list.js`                                                           | Estado nuevo (`fieldErrors`, `inFlight`); los métodos de escritura usan el mixin: renombrar, moneda, presupuesto, alta, edición de la fila y del precio.   |
| `resources/js/list/polling.js`                                                   | Tras fusionar, poda los errores de ítems que ya no existen (RF-23); respeta lo que ya conserva del borrador (RF-22).                                       |
| `resources/js/home.js`                                                           | Separa el error de campo del genérico; lee `errors.name[0]` del 422.                                                                                       |
| `resources/views/components/field-error.blade.php` (nuevo)                       | Pieza anónima del error en línea: `<p>` con `x-show`/`x-text` sobre una clave de error.                                                                    |
| `resources/views/list.blade.php`, `home.blade.php`                               | `novalidate`, `::aria-invalid`, `::aria-describedby`, `x-on:input` que limpia el error, `<x-field-error>` por campo, `id` y `label` del nombre en la fila. |
| `public/sw.js`                                                                   | `CACHE_VERSION` `v9`.                                                                                                                                      |
| `tests/e2e/list-validation.spec.js` (nuevo), `home.spec.js`, `dark-mode.spec.js` | Verificación de RF-1 a RF-38 con navegador.                                                                                                                |
| `tests/Feature/` (`ServiceWorkerTest`, un test de marcado)                       | Versión del shell y atributos de marcado que no necesitan navegador.                                                                                       |
| `AGENTS.md`, `docs/ui-guidelines.md`                                             | Convención del error en línea, ids reservados y fila de color en la tabla de roles.                                                                        |

## Modelo de datos

Sin cambios en BD, API ni esquema. Estado de cliente nuevo, solo en `list.js`:

- `fieldErrors: {}` — mapa `clave → mensaje`. Claves de la lista: `rename`,
  `currency`, `budget`, `newName`, `newQuantity`, `newPrice`, `newAuthor`;
  de la fila: `item:<id>:name`, `item:<id>:quantity`, `item:<id>:price`.
  El mapa vive en el componente y **no** en el ítem, porque `normalize()` lo
  reemplaza en cada sync.
- `inFlight: new Set()` — claves de escritura en vuelo (`rename`, `currency`,
  `budget`, `add`, `item:<id>:edit`, `item:<id>:price`).

En la home, `homeCreate` pasa de `{ error }` a `{ error, invalid }`.

## Contrato de cada pieza

### Claves y campos (servidor → vista)

| Campo del 422      | Clave                | Input                | Error (`id`)                |
| ------------------ | -------------------- | -------------------- | --------------------------- |
| `name` (renombrar) | `rename`             | `#rename-input`      | `#rename-error`             |
| `currency`         | `currency`           | `#currency-input`    | `#currency-error`           |
| `budget`           | `budget`             | `#budget-input`      | `#budget-error`             |
| `name` (alta)      | `newName`            | `#new-item`          | `#new-item-error`           |
| `quantity` (alta)  | `newQuantity`        | `#new-quantity`      | `#new-quantity-error`       |
| `price` (alta)     | `newPrice`           | `#new-price`         | `#new-price-error`          |
| `added_by` (alta)  | `newAuthor`          | `#added-by`          | `#added-by-error`           |
| `name` (fila)      | `item:<id>:name`     | `#name-<id>` (nuevo) | `#item-error-name-<id>`     |
| `quantity` (fila)  | `item:<id>:quantity` | `#quantity-<id>`     | `#item-error-quantity-<id>` |
| `price` (fila)     | `item:<id>:price`    | `#price-<id>`        | `#item-error-price-<id>`    |
| `name` (home)      | — (`invalid`)        | `#list-name`         | `#list-name-error`          |

### `validation.js`

- `fieldMessages(errors, map)` (puro): recibe `e.errors` y un mapa
  `{ campoServidor: clave }`; devuelve `{ clave: primerMensaje }` solo para los
  campos que el servidor nombra y que figuran en el mapa. Vacío = no hay campo.
- `fieldError(key)`: mensaje o `''` (lo lee la vista).
- `setFieldErrors(map)`: reemplaza el error de cada clave (RF-6); devuelve
  `true` si mostró alguno.
- `clearFieldError(key)` y `clearItemErrors(id)`.
- `rejectWithFields(e, map)`: si `e.status === 422` y hay campos nombrados,
  los pone en línea y devuelve `true`; el llamador **conserva** además
  `this.error = …` (RF-7).
- `guarded(key, fn)`: si `key` está en `inFlight` no hace nada (RF-27); si no,
  la marca, ejecuta y la quita en `finally`.
- `focusFirstError(ids)`: tras `$nextTick`, enfoca el primer id presente y
  llama a `scrollIntoView({ block: 'nearest' })` en su error (RF-10, RF-11).
- `hasItemError(id)`: `true` si alguna clave `item:<id>:*` tiene mensaje.

### `<x-field-error>`

Props: `key` (expresión JS que evalúa a la clave), `alert` (booleano literal,
solo la home). Atributos adicionales se suman con `class` (pieza 008). Pinta
`<p x-show="fieldError(KEY)" x-text="fieldError(KEY)" style="display:none"
class="text-sm text-red-600 dark:text-red-400">`. **Sin** `role` en la lista
(RF-9); con `role="alert"` solo donde se pasa `alert` (home, RF-31). Sin fondo
ni la clase `bg-red-50`.

### Vistas

- `novalidate` en los formularios de renombrar, moneda y alta (RF-17).
- Cada input: `::aria-invalid="!!fieldError(KEY)"` y
  `::aria-describedby="fieldError(KEY) ? 'ID' : null"`, más `x-on:input` que
  llama a `clearFieldError(KEY)` (RF-4). El input del alta conserva sus atributos
  de combobox y añade estos, sin quitar ninguno.
- Error de renombrar/moneda/presupuesto: bajo el input; el formulario recibe
  `flex-wrap` y el `<p>`, `basis-full`.
- Error del alta: un `<p>` tras cada fila/campo (nombre bajo la primera fila,
  cantidad y precio bajo la segunda, autor bajo su input), fuera de la fila para
  no estirar «Agregar».
- Errores de la fila: un contenedor en la fila 3 del grid del `<li>`
  (`col-span-3 col-start-2 row-start-3`) con los tres `<x-field-error>`.
- Editor de nombre de la fila: `:id="'name-' + item.id"` y un
  `<label class="sr-only" :for="…">Nombre de …</label>` (RF-26).

### Métodos de `list.js` (efecto observable)

| Método                                          | Antes                  | Después                                                                                                                                                    |
| ----------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renameList`                                    | vacío → cierra         | vacío → error `rename` y no envía (RF-12); 422 con `name` → error en línea y editor abierto (RF-29)                                                        |
| `renameCurrency`                                | vacío → cierra         | vacío → `currency` (RF-13); 422 → en línea                                                                                                                 |
| `saveBudget`                                    | 422 → solo global      | 422 → global + `budget` en línea                                                                                                                           |
| `addItem`                                       | vacío → `return`       | vacío → `newName` (RF-14); 422 → cada campo en línea y valores conservados (RF-28)                                                                         |
| `commitEdit`                                    | cierra y envía         | nombre vacío → error y editor abierto (RF-15); cierra solo al éxito; 422 con campo → abierto con borrador (RF-19); 422 sin campo → cierra y global (RF-25) |
| `commitEditPrice`                               | cierra y envía         | cierra solo al éxito; 422 → abierto con error (RF-19); vacío sigue borrando el precio (RF-18)                                                              |
| `commitEditOnFocusOut`, `commitPriceOnFocusOut` | siempre envían         | si `hasItemError(id)` no envían (RF-20)                                                                                                                    |
| Escape de la fila                               | `item.editing = false` | `cancelEdit(item)` limpia error y restaura el borrador (RF-21)                                                                                             |

La salida por foco (`focusout`) solo envía si no hay error; Enter siempre envía.

### Home

- `create()`: nombre vacío → `error = 'Escribe un nombre para la lista.'`,
  `invalid = true`. Respuesta 422 con `errors.name` → `error = errors.name[0]`,
  `invalid = true` (RF-30). 429, red y 5xx → mensajes actuales con
  `invalid = false` (RF-32). `x-on:input` limpia ambos.
- Vista: `::aria-invalid="invalid"`, `::aria-describedby="invalid ? 'list-name-error' : null"`
  y `<x-field-error alert>` con `id="list-name-error"` (RF-31).

## Algoritmos no triviales

### Cierre diferido del editor de la fila (RF-15, RF-19, RF-20, RF-25)

1. `commitEdit(item)`: calcula el payload como hoy (solo cambios). Sin cambios →
   cierra y no escribe (sin error). Nombre vacío → `setFieldErrors`, sin
   petición, editor abierto.
2. Con payload: `guarded(key, …)`. El editor **sigue abierto** durante la
   petición; el polling lo preserva por `editing` (RF-22).
3. Éxito → `upsert(updated)` reemplaza el ítem con `editing: false`
   (se cierra), `clearItemErrors(id)`, `this.error = ''`.
4. 422 con campos mapeados → errores en línea, editor abierto, `this.error` con el
   texto global de hoy (RF-7), foco al primer campo **solo si el envío fue
   explícito** (Enter). 422 sin campos mapeados u otro fallo (red, 429, 5xx) →
   se cierra como hoy y queda solo el global (RF-25).
5. Un cambio en el valor limpia el error (RF-4); la siguiente salida de foco
   vuelve a enviar.

El precio sigue el mismo esquema con su propia clave y su propia guarda.

### Poda por sync (RF-23)

`syncOnce` ya calcula `removed` (`polling.js:89`). Tras reconstruir `items`, se
borran de `fieldErrors` las claves cuyo `<id>` ya no existe en `items`. No se toca
`editing` de un ítem que sigue existiendo: marcarlo comprado desde otro
dispositivo no cierra su editor.

### Foco sin robarlo (RF-10, RF-38)

Un envío por Enter o por el botón «Guardar»/«Agregar» es explícito: tras el 422 se
enfoca el primer campo con error (RF-10). Un envío por `focusout` ocurre porque el
usuario ya fue a otro control: ahí no se roba el foco, y el error queda
visible y descrito (RF-3, RF-38). Cada método de escritura recibe
`{ explicit }` y solo `focusFirstError` depende de él; el cambio quedó recogido
en `CHG-1` de la spec.

## Decisiones técnicas

1. **Errores en un mapa del componente, no en el ítem.** Descartado: guardar
   `item.errors`, porque `normalize()` lo borra en cada sync y obligaría a ampliar la
   fusión de `polling.js` con otro campo.
2. **Fragmento `list/validation.js`.** Descartado: añadirlo a `list.js` (ya 721
   líneas; `AGENTS.md` pide un fragmento nuevo para un tema con lógica propia).
3. **Pieza `<x-field-error>`.** Descartado: repetir el `<p>` en las 11 posiciones
   (el patrón 008 existe para evitar esa repetición y el color/`dark:` quedan
   en un solo sitio).
4. **Sin `role` en el error en línea de la lista.** Descartado: `role="alert"` por
   campo, porque duplica el anuncio del aviso global (RF-9) y rompe los locators
   `p[role="alert"]` con _strict mode violation_.
5. **`aria-describedby` solo mientras hay error.** Descartado: dejarlo siempre
   apuntando a un `<p>` vacío (ruido para lectores de pantalla).
6. **El mensaje es `errors.<campo>[0]` del servidor.** Descartado: textos propios
   del cliente para el 422, porque duplicarían las reglas (constitución 9) y los
   mensajes ya están fijados por tests de la 001. Los únicos textos propios son los
   cuatro de «campo vacío».
7. **El editor de la fila se cierra al éxito, no al enviar.** Descartado:
   cerrar optimista y reabrir al fallar; pierde el foco y el borrador y complica el
   sync. Efecto secundario aceptado: el editor queda abierto durante la petición.
8. **`novalidate` en vez de quitar `required`.** Descartado: quitar `required`,
   que pierde la semántica del campo obligatorio para lectores de pantalla.
9. **Guarda de envío en vuelo con un `Set` por clave.** Descartado: deshabilitar el
   botón, que saca el foco del botón y no cubre el envío por Enter.
10. **Home con `error` + `invalid` en el mismo `<p>`.** Descartado: dos `<p>`
    (genérico y de campo), que obligaría a dos regiones de anuncio.
11. **Sin dependencias nuevas** (constitución 1).

## Riesgos

- **R1 — Tests que codifican el cierre antiguo.** `list-price.spec.js:142-152` y
  `list-budget.spec.js:71-87` asumen el editor cerrado o el aviso como único
  mensaje. Mitigación: ajustar solo lo que dependa del cierre (RF-19 lo cambia) y
  no eliminar ninguna aserción; T0 registra los conteos y cada tarea corre la
  suite completa.
- **R2 — Foco en el envío por salida de campo.** Enfocar tras un `focusout`
  robaría el foco a lo que el usuario acaba de tocar. Resuelto en `CHG-1`: solo se
  enfoca en envíos explícitos (RF-10) y el otro caso deja el foco quieto (RF-38).
  Mitigación del riesgo residual: un e2e que comprueba que el foco no cambia tras
  un `focusout` rechazado.
- **R3 — Doble anuncio.** `aria-describedby` más el aviso global pueden leerse
  dos veces. Mitigación: sin `role` ni `aria-live` en el error en línea de la
  lista (RF-9); se acepta la lectura de la descripción al enfocar (RF-3).
- **R4 — Maquetación.** Las filas de renombrar y alta se estiran si el error
  entra en la fila. Mitigación: el error va fuera de la fila (`basis-full` o en
  su propia línea) y se revisa a 375 y 1280 px con axe y capturas.
- **R5 — Combobox del alta.** `aria-invalid`/`aria-describedby` se suman a
  `aria-controls`/`aria-expanded`/`aria-activedescendant`. Mitigación: atributos
  con `::` que no pisan los existentes y un e2e que verifica ambos juegos.
- **R6 — Carrera con el polling.** Un sync puede llegar con la petición en vuelo.
  Mitigación: el editor sigue abierto por `editing`; el mapa de errores no depende del
  objeto del ítem y `guarded` evita el segundo envío.
- **R7 — Home en el shell cacheado.** Sin subir `CACHE_VERSION` las instalaciones
  siguen con la home vieja. Mitigación: `v9` y `ServiceWorkerTest` (RF-33).
- **R8 — `commitEditOnFocusOut` con `setTimeout(0)`.** La decisión se toma tras el
  cambio de foco; si el error aparece entre medias se podría enviar de más.
  Mitigación: la comprobación `hasItemError` se hace dentro del `setTimeout`.
- **R9 — Teclado en pantalla.** `scrollIntoView` no garantiza visibilidad con el
  teclado. Aceptado: se verifica con el emulador móvil (viewport corto) y se
  documenta que no se probó en un teléfono real.

## Estrategia de verificación

Puerta de cada tarea (constitución 3): `php artisan test` y, si toca
`resources/js/`, `pnpm exec playwright test`; además Pint y Larastan.

- **T0 baseline**: 294 Pest y 221 Playwright, registrados.
- **Pest**: `ServiceWorkerTest` (`v9`); un test de marcado de `list` y `home`
  (`novalidate`, ids de los errores, `aria` en la home, sin `role` en el error de la
  lista).
- **Playwright** `list-validation.spec.js`, con el servidor real cuando el 422 se
  puede provocar (presupuesto, precio) y `page.route` cuando no (nombre largo,
  campo sin mapa):
    - `aria-invalid` y `aria-describedby` presentes y apuntando al error (RF-2, RF-3).
    - Error visible y limpio al editar o al cerrar (RF-4, RF-5) y reemplazado (RF-6).
    - Aviso global conservado con su texto (RF-7) y solo global sin campo (RF-8).
    - Sin `role` y sin `bg-red-50` en el error en línea (RF-9).
    - Foco en el primer campo con envío explícito, foco quieto tras un `focusout` y error en el viewport (RF-10, RF-11, RF-38).
    - Cuatro textos vacíos, sin petición ni burbuja (`page.on('request')`) (RF-12 a RF-17).
    - Cantidad y precio vacíos borran el valor sin error (RF-18).
    - Editor de la fila: abierto con borrador, Enter reenvía, blur no, Escape
      restaura, sync conserva, ítem borrado quita el editor, editores independientes
      (RF-19 a RF-25) y nombre accesible (RF-26).
    - Doble Enter envía una sola petición (RF-27).
    - Alta, renombrar, moneda y presupuesto con 422 (RF-28, RF-29).
- **Playwright** `home.spec.js`: 422 de `errors.name`, nombre vacío con `role="alert"`,
  429/red/5xx sin `aria-invalid` (RF-30 a RF-32).
- **axe** en `dark-mode.spec.js`: cada campo con error, claro y oscuro, 375 y
  1280 px (RF-36, RF-37).
- **Mutación**: romper el `aria-describedby` de un campo, o dejar que `commitEdit`
  cierre antes de la respuesta, debe hacer fallar un e2e.
- **Manual**: pasada de teclado y revisión con lector de pantalla en un celular
  si hay uno disponible; si no, se registra como no probada.

## Cobertura de RF

| RF                     | Pieza                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| RF-1, RF-6, RF-7, RF-8 | `validation.js` (`fieldMessages`, `setFieldErrors`, `rejectWithFields`), métodos de `list.js`  |
| RF-2, RF-3             | `::aria-invalid` y `::aria-describedby` en `list.blade.php` y `home.blade.php`                 |
| RF-4                   | `x-on:input` + `clearFieldError`                                                               |
| RF-5                   | `$watch` de `editingName`/`editingCurrency`/`editingBudget`, `cancelEdit`, éxito de la fila    |
| RF-9                   | `<x-field-error>` sin `role` en la lista                                                       |
| RF-10, RF-11, RF-38    | `focusFirstError` (solo con envío explícito) y `scrollIntoView` del error                      |
| RF-12 a RF-15, RF-16   | `renameList`, `renameCurrency`, `addItem`, `commitEdit`                                        |
| RF-17                  | `novalidate` en los tres formularios                                                           |
| RF-18                  | `commitEdit` (cantidad) y `commitEditPrice`/`clearPrice`                                       |
| RF-19, RF-20, RF-21    | `commitEdit`, `commitEditPrice`, `commitEditOnFocusOut`, `commitPriceOnFocusOut`, `cancelEdit` |
| RF-22, RF-23, RF-24    | mapa por clave + poda en `polling.js`                                                          |
| RF-25                  | rama «sin campo» de `commitEdit`/`commitEditPrice`                                             |
| RF-26                  | `id` y `label` del nombre en la fila                                                           |
| RF-27                  | `guarded`                                                                                      |
| RF-28, RF-29           | `addItem`, `renameList`, `renameCurrency`, `saveBudget`                                        |
| RF-30, RF-31, RF-32    | `home.js` + `home.blade.php`                                                                   |
| RF-33                  | `public/sw.js` (`v9`) + `ServiceWorkerTest`                                                    |
| RF-34, RF-35           | sin cambios de servidor ni del aviso global; los tests existentes lo fijan                     |
| RF-36, RF-37           | clases `text-red-600 dark:text-red-400`, axe a 375/1280 px en ambos temas                      |
