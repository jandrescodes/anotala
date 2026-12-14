# Spec 010 — Validaciones de formularios

**Estado:** propuesta

## Contexto y objetivo

El servidor ya valida todo con Form Requests y devuelve, ante un 422, el mensaje
propio de cada campo. El cliente casi no lo aprovecha: los errores salen en un
único aviso rojo global arriba de la lista, lejos del campo que falló, y ningún
campo se marca como inválido para quien usa un lector de pantalla. Además hay
huecos concretos: escribir solo espacios al renombrar, cambiar la moneda, agregar
un ítem o editar su nombre no hace nada y no avisa; un campo vacío muestra la
burbuja nativa del navegador en vez de un mensaje propio; los editores de la
fila (nombre, cantidad y precio) se cierran antes de enviar, de modo que un
error del servidor pierde lo escrito; y en la home un 422 se confunde con una
caída del servidor.

Esta feature muestra el error junto al campo que lo causó, con el mensaje que
ya envía el servidor, lo vincula al campo de forma accesible, conserva lo que el
usuario escribió cuando algo falla y avisa de los envíos vacíos sin molestar al
servidor. El aviso global actual se conserva tal cual.

No cambia el contrato de la API, las reglas de validación ni sus mensajes, el
sync por polling, el modelo de datos ni el resto de la interfaz.

## Usuarios / actores

Quien usa la lista de compras desde un celular o desde un escritorio, y quien la
usa con un lector de pantalla o solo con teclado. No aparecen actores nuevos.

## Historias de usuario

- H1: Como usuario quiero ver el error junto al campo que lo causó, para saber
  qué corregir sin buscar un aviso arriba.
- H2: Como usuario quiero que, si guardar el precio, la cantidad o el nombre de
  un ítem falla, lo que escribí siga ahí para corregirlo en vez de perderlo.
- H3: Como usuario quiero un aviso claro cuando dejo un campo vacío, en vez de
  que no pase nada o aparezca la burbuja del navegador.
- H4: Como usuario de lector de pantalla quiero que el campo con error se anuncie
  como inválido y que se lea su mensaje al enfocarlo.
- H5: Como usuario quiero que al crear una lista con un nombre demasiado largo
  la home me diga qué pasó y no que «no se pudo crear».

## Requisitos funcionales (criterios de aceptación en EARS)

Definiciones. **Error en línea**: el texto de error mostrado debajo del campo al
que pertenece, dentro del mismo formulario o fila. **Aviso global**: el aviso
rojo actual de la vista de lista. **Campo con error**: un campo de entrada de la
home o de la vista de lista (nombre en la home, nombre de la lista, moneda,
presupuesto, y nombre, cantidad, precio o «quién lo agrega» de un ítem).
**Rechazo con campos**: una respuesta 422 cuyo cuerpo nombra al menos un campo
con error; el error en línea muestra el primer mensaje del servidor para cada
campo. **Editores de la fila**: los de nombre, cantidad y precio de un ítem ya
agregado. **Vacío**: valor sin caracteres tras recortar los espacios.

### Error en línea

- RF-1: WHEN the server answers a submission with a field rejection, THE SYSTEM shall show, below each field it names, the first message the server gives for that field.
- RF-2: WHILE a field shows an inline error, THE SYSTEM shall expose the field as invalid to assistive technology.
- RF-3: WHILE a field shows an inline error, THE SYSTEM shall associate the error text with the field so that it is read when the field receives focus.
- RF-4: WHEN the user edits a field that shows an inline error, THE SYSTEM shall remove the error and the invalid state.
- RF-5: WHEN the user closes or cancels an editor that shows an inline error, THE SYSTEM shall remove that error.
- RF-6: WHEN a new rejection names a field that already shows an inline error, THE SYSTEM shall replace the error with the new message.
- RF-7: WHEN the server answers a write with a field rejection, THE SYSTEM shall keep showing the global notice with its current text, in addition to the inline error.
- RF-8: IF the server rejects a write with a validation error that names no field the view shows, THEN THE SYSTEM shall show only the global notice.
- RF-9: WHERE the view shows the global notice, THE SYSTEM shall not present the inline error as a live region, so that the error is announced once.
- RF-10: WHEN a submission the user triggers explicitly (Enter or the form's button) ends with inline errors, THE SYSTEM shall move focus to the first field that shows one.
- RF-11: WHEN an inline error appears, THE SYSTEM shall keep it visible on screen, including with the on-screen keyboard open.
- RF-38: IF a submission is triggered by focus leaving the field and ends with an inline error, THEN THE SYSTEM shall not move focus and shall keep the error visible and associated with its field.

### Campos vacíos

- RF-12: WHEN the user submits the rename form with an empty value, THE SYSTEM shall show the inline error «Escribe un nombre para la lista.» and send no request.
- RF-13: WHEN the user submits the currency form with an empty value, THE SYSTEM shall show the inline error «Escribe una moneda.» and send no request.
- RF-14: WHEN the user submits the new-item form with an empty name, THE SYSTEM shall show the inline error «Escribe el nombre del ítem.» and send no request.
- RF-15: WHEN the user confirms the name editor of an item row with an empty value, THE SYSTEM shall keep the editor open, show the inline error «El nombre no puede quedar vacío.» and send no request.
- RF-16: IF an empty value is detected before sending, THEN THE SYSTEM shall show only the inline error and not the global notice.
- RF-17: THE SYSTEM shall not show the browser's native validation bubble in the rename, currency and new-item forms.
- RF-18: WHEN the user confirms the quantity or price editor of an item row with an empty value, THE SYSTEM shall clear that value without showing an error.

### Editores de la fila

- RF-19: WHEN the server answers the edit of an item's name, quantity or price with a field rejection, THE SYSTEM shall keep that editor open with what the user typed and show the error inline.
- RF-20: WHILE an editor of the row shows an inline error, THE SYSTEM shall send its draft only when the user confirms it with Enter, and not when focus leaves the field.
- RF-21: WHEN the user presses Escape in an editor of the row that shows an inline error, THE SYSTEM shall close it, restore the last saved value and remove the error.
- RF-22: WHILE an editor of the row shows an inline error, WHEN a sync brings changes to that item, THE SYSTEM shall keep the editor open with its draft and its error.
- RF-23: WHEN an item whose editor shows an inline error is deleted or cleared from another device, THE SYSTEM shall remove the editor and its error together with the item.
- RF-24: THE SYSTEM shall keep the draft and the inline error of each editor of the row independent of those of any other editor.
- RF-25: IF the server rejects the edit of an item with a validation error that names no field, THEN THE SYSTEM shall close the editor as it does today and show only the global notice.
- RF-26: THE SYSTEM shall give the item-name editor of the row an accessible name.
- RF-27: WHILE a write for a field is in flight, THE SYSTEM shall not send a second write for the same field.

### Alta de ítem, renombrar, moneda y presupuesto

- RF-28: WHEN the server answers the addition of an item with a field rejection, THE SYSTEM shall show each message next to its own field and keep the typed values.
- RF-29: WHEN the server answers renaming the list, changing its currency or setting its budget with a field rejection, THE SYSTEM shall keep that editor open and show the error inline.

### Home

- RF-30: WHEN the server answers the creation of a list with a field rejection on its name, THE SYSTEM shall show the server's message as an inline error below the name field.
- RF-31: WHEN the user submits the creation form with an empty name, THE SYSTEM shall show the inline error «Escribe un nombre para la lista.», announce it as an alert and expose it as the field's error (RF-2, RF-3).
- RF-32: IF creating a list fails for a reason other than a field rejection (limit, connection or server error), THEN THE SYSTEM shall keep showing its current message for that case and shall not mark the field as invalid.
- RF-33: WHEN the app updates after the home page changed, THE SYSTEM shall serve the updated home page from the cached app shell.

### Compatibilidad y accesibilidad

- RF-34: THE SYSTEM shall keep the API contract, the server's validation rules, messages and status codes unchanged.
- RF-35: THE SYSTEM shall keep the text and the appearance of the global notice unchanged.
- RF-36: THE SYSTEM shall render inline errors with a contrast ratio of at least 4.5:1 against their background, in light and dark themes, without reducing any control below 44 px.
- RF-37: THE SYSTEM shall show each field's inline error without accessibility violations at 375 px and 1280 px, in light and dark themes.

## Requisitos no funcionales

- **El servidor decide la validez** (constitución 9): el cliente no duplica reglas
  de precio, presupuesto ni longitudes; solo avisa de los envíos vacíos y muestra
  el mensaje que devuelve el servidor.
- **El servidor gana si discrepa**: el cliente solo comprueba que un valor no
  esté vacío; si el servidor rechaza uno que el cliente dejó pasar, rige su
  mensaje (RF-1).
- **Sin dependencias nuevas** (constitución 1).
- **Vistas delgadas** (constitución 9): sin `<script>` ni `<style>` inline; los
  elementos nuevos llevan sus variantes `dark:` desde el principio.
- **Identificadores propios**: cada error en línea lleva su `id`, sin reutilizar
  los fondos ni los `id` reservados para los avisos ni el rol del aviso global,
  para no romper los locators de los tests e2e existentes.
- **Verificación como puerta** (constitución 3): `php artisan test`,
  `pnpm exec playwright test`, Pint y Larastan en verde.
- **Mobile-first** (constitución 10): verificación a 375 y 1280 px.

## Casos límite

- Un 422 por el tope de 200 ítems no nombra campos: solo sale el aviso global (RF-8).
- Un error de red o un 429 al guardar no es un error de validación: se mantiene
  el aviso global actual y ningún campo se marca como inválido (RF-32 en la home).
- Un valor igual al actual al renombrar o cambiar la moneda cierra el editor sin
  petición y sin error, como hoy.
- Cantidad o precio vacíos en el editor de la fila son válidos: borran el valor
  (RF-18).
- Si dos dispositivos editan el mismo ítem, el sync no borra un borrador con error
  abierto (RF-22); si lo borran o lo limpian, el editor desaparece (RF-23).
- Un campo con error al que se envía un valor corregido y vuelve a ser rechazado
  muestra el mensaje nuevo (RF-6).
- Varios errores a la vez (p. ej. nombre y precio al agregar): cada uno junto a su
  campo y, si el envío fue explícito, el foco va al primero (RF-10, RF-38).
- Un mensaje con varias líneas del servidor para un campo: se muestra la primera.
- Perder o recuperar la conexión no crea ni borra errores en línea: solo los borran
  editar o cancelar (RF-4, RF-5); una caída de red nunca es un error de campo.
- La lista borrada por otro dispositivo mientras un editor tiene un error: rige el
  comportamiento actual (aviso «Esta lista ya no existe.»).
- El campo del nuevo ítem es un combobox con sugerencias: el error se añade a sus
  atributos actuales sin quitarlos y las sugerencias se comportan como hoy.

## Fuera de alcance

- Unificar o reescribir los textos del aviso global.
- Duplicar en el cliente las reglas del servidor (regex de precio y presupuesto,
  longitudes).
- Cambiar los mensajes, las reglas o los códigos de la API.
- Subir «Agregar» de 42 px a 44 px y el alto de los campos de renombrar y moneda
  (pendientes de accesibilidad aparte).
- Un aviso global en la home.
- Los errores dentro de los diálogos de confirmación, que no cambian.
- Cualquier cambio en el sync, el modelo de datos o el resto de la interfaz.

## Criterios de finalización

- [ ] RF-1 a RF-38 verificados con Playwright (error en línea con `aria-invalid` y
      descripción asociada, borrado al editar, editores de la fila que conservan
      el borrador ante un 422, envíos vacíos sin petición, home con error de
      campo) y con Pest donde toque (`CACHE_VERSION` nueva en `ServiceWorkerTest`).
- [ ] Prueba de mutación: romper la asociación del error con su campo, o dejar
      que el editor de la fila se cierre tras un 422, hace fallar un e2e.
- [ ] `php artisan test`, `pnpm exec playwright test`, `vendor/bin/pint --test` y
      `vendor/bin/phpstan analyse` en verde, ninguna aserción existente eliminada y
      axe sin violaciones a 375 y 1280 px en claro y en oscuro con cada error
      visible.
- [ ] `AGENTS.md` y `docs/ui-guidelines.md` documentan la convención del error en
      línea (ids, color, asociación al campo) y los `id` nuevos reservados.
- [ ] Versión **1.9.0** en `CHANGELOG.md` y roadmap en «Hecho ✅» tras
      `/sdd:validate`.

## Dudas abiertas

Ninguna. Los textos de los envíos vacíos y las decisiones de la revisión de la
fase 3 están en Clarificaciones.

## Clarificaciones

### Fase 2 — spec inicial

Decisiones del usuario (2026-12-12) sobre las opciones del análisis previo del
repo; revisables antes de `/sdd:plan`.

- **Editores de la fila**: ante un 422 se quedan abiertos con el borrador y el
  error en línea (no se cierran con el aviso global como hoy).
- **Campos vacíos**: error en línea sin petición y sin la burbuja nativa, igual
  que la home desde la spec 009 (CHG-1).
- **Home**: el error se vincula al campo y un 422 muestra el mensaje del
  servidor; implica renovar `CACHE_VERSION`.
- **Accesibilidad vecina**: solo entra la etiqueta del editor de nombre de la
  fila; el botón «Agregar» de 42 px y el alto de renombrar y moneda quedan fuera.
- **Aviso global**: se conserva igual y el error en línea se añade (decisión
  delegada por el usuario al agente, 2026-12-12), para no tocar los e2e que lo
  localizan.
- **Versión**: entra en la **1.9.0**, no en una 1.10.0.

### Fase 3 — clarify (2026-12-12)

Se revisó la spec en cuatro bloques (29 hallazgos); el usuario pidió resolverlos
todos y se cerraron con criterio del repo, revisables antes de `/sdd:plan`. La
numeración se rehízo entera (de RF-1 a RF-28 pasó a RF-1 a RF-37) porque la
spec aún no tenía plan ni tareas.

- **Textos de los envíos vacíos** (duda abierta): «Escribe un nombre para la
  lista.» (reutiliza el de la home), «Escribe una moneda.», «Escribe el nombre
  del ítem.» y «El nombre no puede quedar vacío.» (tocó RF-12 a RF-15).
- **«Field-named» y «Rechazo con campos»** (1): ahora definido y usado en todos
  los RF; se muestra el primer mensaje por campo y una clave sin campo en la
  vista cae al aviso global (tocó RF-1, RF-8).
- **Posición del error** (2): debajo del campo, dentro de su formulario o fila
  (tocó Definiciones, RF-1).
- **Errores de campo vacío y aviso global** (3): solo en línea, sin aviso global,
  porque no hubo petición fallida (tocó RF-16).
- **Salir del campo con error** (4, 5): mientras haya error el borrador solo se
  envía con Enter; editar el valor limpia el error y vuelve al comportamiento
  normal. Cantidad y precio vacíos son válidos (tocó RF-18, RF-20).
- **Escape y borrador** (6): vuelve al último valor guardado conocido (tocó RF-21).
- **Mensajes de la home** (7, 13): validación con campo → mensaje del servidor
  en línea; 429, conexión y servidor → su mensaje actual; el campo vacío ya
  existente se vincula como error del campo y se anuncia como alerta, porque en
  la home no hay aviso global (tocó RF-30 a RF-32). La burbuja nativa solo se
  quita donde aún existe (tocó RF-17).
- **RF-24 de desarrollo** (8): reescrito como comportamiento: la home
  actualizada se sirve desde el shell cacheado (tocó RF-33).
- **Contraste y estados de axe** (9): umbral 4.5:1 y cada campo con error, claro
  y oscuro, a 375 y 1280 px (tocó RF-36, RF-37).
- **Criterio de mutación truncado** (10): corregido en Criterios de finalización.
- **Anuncio y aviso global** (11, 14): el aviso global conserva texto y aspecto;
  donde exista, el error en línea no es región viva, así que se anuncia una vez
  y se lee su descripción al enfocar (tocó RF-9, RF-35).
- **422 sin campo en los editores de la fila** (12): el editor se cierra como hoy
  y solo sale el aviso global (tocó RF-25).
- **Cambios por sync** (15): el borrador y el error se conservan aunque el valor
  guardado de abajo cambie (tocó RF-22).
- **Varios editores** (16): cada uno lleva su borrador y su error (tocó RF-24).
- **Ítem eliminado, limpiado o comprado desde otro dispositivo** (17): si se
  borra o limpia, el editor desaparece; si solo se marca comprado, el editor se
  conserva (tocó RF-22, RF-23).
- **Doble envío** (18): no se envía una segunda escritura del mismo campo en
  vuelo (tocó RF-27).
- **Foco y teclado en pantalla** (19, 21, 28): el foco va al primer campo con
  error y el error queda visible aun con el teclado abierto (tocó RF-10, RF-11).
- **Combobox de sugerencias** (20): el error se suma a sus atributos actuales y
  las sugerencias no cambian (tocó Casos límite).
- **Conexión perdida o recuperada** (22): no crea ni borra errores en línea
  (tocó Casos límite).
- **«Quién lo agrega»** (23): se conserva RF-28 por si el servidor lo rechaza,
  aunque hoy sea casi inalcanzable.
- **Varios mensajes por campo** (24) y **cambio de campo con error** (25): se
  muestra el primero y un rechazo nuevo reemplaza al anterior (tocó RF-1, RF-6).
- **Detalle de implementación en la spec** (26): se acepta, como en las specs 007
  a 009, para fijar los contratos accesibles (ids y atributos viven en el plan).
- **Cliente y servidor** (27): el cliente solo comprueba «vacío»; si discrepan,
  manda el servidor (tocó Requisitos no funcionales).
- **Idioma de los EARS** (29): palabras clave en inglés y prosa en español, como
  en las specs 006 a 009 (constitución 8).

## Cambios

### CHG-1 — 2026-12-12 — El foco al error no se roba al salir de un campo

- Type: modify
- FRs: RF-10, RF-38
- Reason: Al salir de un campo con el ratón o el dedo, mover el foco al primer error se lo quitaría al control que el usuario acaba de tocar. El foco solo se mueve cuando el usuario envía de forma explícita; en el otro caso el error queda visible y descrito.
