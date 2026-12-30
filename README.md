<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
  <img src="docs/images/logo-light.svg" alt="Anótala" height="72">
</picture>

**PWA de listas compartidas (compras, tareas, viajes…), sin cuentas de usuario.**

[![CI](https://github.com/jandrescodes/anotala/actions/workflows/ci.yml/badge.svg)](https://github.com/jandrescodes/anotala/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/jandrescodes/anotala?label=versi%C3%B3n)](https://github.com/jandrescodes/anotala/releases)
![PHP](https://img.shields.io/badge/PHP-8.2-777BB4?logo=php&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?logo=laravel&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-instalable-5A0FC8?logo=pwa&logoColor=white)
![Tests](https://img.shields.io/badge/tests-Pest%203.8%20%2B%20Playwright-25A162?logo=pest&logoColor=white)
![Licencia](https://img.shields.io/badge/licencia-MIT-blue)

[Características](#características) ·
[Cómo funciona](#cómo-funciona) ·
[Instalación](#instalación) ·
[Documentación](#documentación) ·
[Changelog](CHANGELOG.md)

</div>

Crea una lista, comparte el enlace y todos los que la abran ven y editan los mismos ítems
en tiempo casi real. Cada lista se identifica por un `slug` no adivinable que es
la **única llave de acceso**: no hay registro, login ni contraseñas.

<p align="center">
  <img src="docs/images/screenshot-lista-light.png" alt="Lista en modo claro" width="280">
  &nbsp;&nbsp;
  <img src="docs/images/screenshot-lista-dark.png" alt="Lista en modo oscuro" width="280">
</p>

## Características

- **Sin cuentas.** El enlace de la lista es la credencial; nada que recordar.
- **Colaboración en vivo.** Agregar, editar, marcar y borrar ítems; los cambios
  se propagan entre dispositivos por _polling_ HTTP (sin WebSockets).
- **Resolución de conflictos** campo por campo con versionado optimista
  (última escritura gana, por campo).
- **Precios y moneda.** Cada ítem puede tener un precio opcional; cada lista
  define su moneda y muestra el total pendiente con formato decimal preciso.
- **Compra semanal.** Reiniciar las compras (con deshacer), duplicar una lista
  como plantilla y copiarla como texto plano para pegarla en un mensaje.
- **Armar y planear la lista.** Reordenar los pendientes arrastrando el asa o
  con botones subir/bajar, autocompletar nombres desde los ítems de la propia
  lista y fijar un presupuesto opcional que avisa cuánto se excede.
- **Compartir por Web Share y QR.** Compartir el enlace con la hoja nativa,
  copiarlo o mostrar un código QR centrado para abrir la lista en otro celular.
  El QR se genera en el navegador, sin peticiones nuevas, y su botón es
  operable por teclado.
- **Errores en línea.** Si el servidor rechaza un campo, el mensaje sale justo
  debajo de él y lo escrito no se pierde; los editores de la fila se quedan
  abiertos con tu borrador. Los campos vacíos avisan sin molestar al servidor.
- **Cantidad editable.** La cantidad se puede indicar al agregar un ítem o
  corregir después desde la lista.
- **Instalable como PWA.** Manifest + service worker; funciona en modo pantalla
  completa y mantiene visible la última lectura conocida sin conexión.
- **Modo oscuro.** La interfaz sigue el tema del sistema, sin interruptor ni
  preferencia guardada, con contraste AA también en oscuro y el QR siempre
  sobre blanco para poder escanearlo.
- **Mobile-first y responsive.** Diseñada primero para celular (targets
  táctiles de 44px, contraste AA) y adaptada a desktop con una card centrada.
- **Endurecida.** Slug de 128 bits como única llave, sin CORS comodín,
  `Referrer-Policy: no-referrer`, HSTS, sin enmarcado (`frame-ancestors 'none'`)
  y límites de tasa por IP.
- **Hosting compartido.** Sin colas, schedulers ni procesos persistentes:
  corre en un plan de hosting compartido estándar.

## Cómo funciona

| Tema           | Decisión                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Acceso         | El `slug` no adivinable de la URL (`/l/{slug}`) es la única llave; no hay usuarios ni sesiones.  |
| Sincronización | Cada escritura sube un contador de versión por lista; los clientes piden el delta con un cursor. |
| Conflictos     | Escrituras parciales por campo, con versionado optimista: gana la última por campo.              |
| Sin conexión   | El service worker guarda el shell y la última lectura; las escrituras exigen red.                |
| Despliegue     | El runner construye `vendor/` y `public/build/` y los sube por `rsync` sobre SSH.                |

El detalle está en [`docs/schema.md`](docs/schema.md), [`docs/app-flow.md`](docs/app-flow.md)
y [`docs/deploy.md`](docs/deploy.md).

## Stack

| Capa         | Tecnología                                         |
| ------------ | -------------------------------------------------- |
| Backend      | PHP 8.2, Laravel 12, API REST                      |
| Persistencia | MySQL vía Eloquent                                 |
| Frontend     | Blade + Alpine.js + `qrcode`, empaquetado con Vite |
| PWA          | `manifest.json` + service worker (`sw.js`)         |
| Sync         | Polling HTTP con cursor opaco                      |
| Tests        | Pest 3.8 (API), Playwright + axe-core (cliente)    |

## Requisitos

- PHP **8.2** o superior (las dependencias se resuelven contra 8.2, la versión del CI y de producción)
- MySQL
- Composer **2.10** o superior
- Node.js 26 (LTS) con **pnpm** (se activa con `corepack enable pnpm`; la versión la fija `packageManager`)

## Instalación

```bash
git clone https://github.com/jandrescodes/anotala.git
cd anotala

composer install
pnpm install

cp .env.example .env
php artisan key:generate
# Ajusta DB_DATABASE / DB_USERNAME / DB_PASSWORD en .env
php artisan migrate

pnpm run build
php artisan serve
```

La app queda en `http://localhost:8000`.

## Comandos

| Acción                  | Comando                                                                       |
| ----------------------- | ----------------------------------------------------------------------------- |
| Servidor de desarrollo  | `php artisan serve`                                                           |
| Tests API/persistencia  | `php artisan test` (Pest 3.8)                                                 |
| Tests de navegador      | `pnpm exec playwright test`                                                   |
| Lint/formato            | `vendor/bin/pint`                                                             |
| Análisis estático       | `vendor/bin/phpstan analyse` (Larastan, nivel 5)                              |
| Compilar assets         | `pnpm run build`                                                              |
| Purgar lápidas          | `php artisan items:purge-tombstones --before=<fecha>`                         |
| Purgar listas inactivas | `php artisan lists:purge-inactive` (requiere `SHOPPING_LIST_INACTIVE_MONTHS`) |

Los tests de API corren contra **MySQL**, no SQLite: copia
`.env.testing.example` a `.env.testing`, crea la BD `shopping_list_testing` y
ejecuta `pnpm exec playwright install chromium` la primera vez.

> El proyecto apunta a PHP 8.2, que fija el techo de herramientas: Pest 4 y
> `pest-plugin-browser` exigen PHP 8.3+, así que los tests de la capa de cliente
> corren con Playwright directo, fuera de la suite de Pest.

## Estructura

```
app/Http/Controllers/Api/   Controladores REST (listas, ítems)
app/Models/                  ShoppingList, Item
routes/api.php               Endpoints de la API
resources/js/app.js           Bootstrap global + registro del service worker
resources/js/home.js          Glue de la home (crear lista, "mis listas")
resources/js/list.js          Cliente Alpine (estado, ítems y ajustes de la lista)
resources/js/list/           Fragmentos del cliente: overlays, compartir, polling, sugerencias, orden, validación y helpers
resources/js/throttle.js      Texto compartido del 429 al crear listas
resources/views/             Vistas Blade (piezas reutilizables en `components/`)
public/manifest.json         Manifest PWA
public/sw.js                 Service worker
lang/es/                     Textos en español
docs/                        Constitución, roadmap, despliegue, esquema de datos, flujo de la app y guía de UI
specs/                       Especificaciones por feature (SDD)
.github/workflows/           CI (tests, Pint, Larastan y audit) y deploy a Hostinger
CHANGELOG.md                 Historial de versiones
```

## Documentación

- [`CHANGELOG.md`](CHANGELOG.md) — historial de versiones (Keep a Changelog).
- [`AGENTS.md`](AGENTS.md) — convenciones, comandos y arquitectura (fuente única).
- [`docs/constitution.md`](docs/constitution.md) — principios innegociables.
- [`docs/roadmap.md`](docs/roadmap.md) — estado y backlog.
- [`docs/deploy.md`](docs/deploy.md) — despliegue en hosting compartido.
- [`docs/schema.md`](docs/schema.md) — estructuras de datos persistentes.
- [`docs/app-flow.md`](docs/app-flow.md) — recorridos, estados de error y pantallas.
- [`docs/ui-guidelines.md`](docs/ui-guidelines.md) — convenciones de interfaz y orden de módulos de Alpine.
- [`specs/`](specs/) — especificaciones por feature (`spec.md`, `plan.md`,
  `tasks.md`, `validation.md`).

El proyecto sigue **Spec-Driven Development**: cada feature nace como
`specs/NNN-<slug>/` con spec, plan y tareas antes de tocar código, y no se cierra
hasta que la fase de validación deja su `validation.md`.

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).

<div align="center">

Hecho con ❤️ en Santa Cruz de la Sierra, Bolivia

</div>
