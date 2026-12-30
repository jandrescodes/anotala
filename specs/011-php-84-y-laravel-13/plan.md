# Plan 011 — PHP 8.4 y Laravel 13

## Módulos y responsabilidades

No hay módulos nuevos ni migraciones.

| Archivo                                                                       | Cambio                                                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `docs/constitution.md`                                                        | Principio 1: PHP 8.4, Laravel 13 (primer cambio)                                 |
| `composer.json`, `composer.lock`                                              | Versiones nuevas, `php: ^8.4`, `config.platform.php: 8.4.1`, sin `config.policy` |
| `config/cache.php`                                                            | `serializable_classes => false`                                                  |
| `config/session.php`                                                          | `serialization => 'json'`                                                        |
| `config/*`, `phpunit.xml`, `public/index.php`, `artisan`                      | Contrastados con el esqueleto 13; solo lo aplicable                              |
| `.github/workflows/ci.yml`, `deploy.yml`                                      | PHP 8.4; binario `/opt/alt/php84/usr/bin/php`                                    |
| `.github/dependabot.yml`                                                      | Se retira el `ignore` de Pint                                                    |
| `README.md`, `AGENTS.md`, `docs/deploy.md`, `CHANGELOG.md`, `docs/roadmap.md` | Versiones, requisitos, pasos y novedades evaluadas                               |
| `config/database.php`, `config/logging.php` | Constante `Pdo\Mysql` y `max_files`, como el esqueleto |
| `app/Models/*`, `app/Console/Commands/*` | Atributos PHP |
| `app/Providers/AppServiceProvider.php` | Rechazo de campos no declarados, solo fuera de producción |
| `tests/Feature/*`, `playwright.config.js` | Tests de comportamiento y comentario obsoleto |

## Modelo de datos

Sin cambios ni migraciones; volver atrás no toca la base.

## Versiones destino (recomendación de Laravel 13)

| Paquete                                | Actual   | Restricción                                       |
| -------------------------------------- | -------- | ------------------------------------------------- |
| `laravel/framework`                    | 12       | `^13.17`                                          |
| `laravel/tinker`                       | `^3.1.0` | `^3.0` (se conserva la actual)                    |
| `phpunit/phpunit`                      | 11       | `^12.5.12`                                        |
| `pestphp/pest` / `pest-plugin-laravel` | 3        | `^4.0` (guía de actualización)                    |
| `laravel/pint`                         | `^1.24`  | `^1.27`                                           |
| `laravel/pail`                         | `^1.2.2` | `^1.2.5`                                          |
| `laravel/pao`                          | —        | `^1.0.6` (nuevo en el esqueleto, solo desarrollo) |
| `larastan`, `sail`, resto              |          | última estable compatible                         |

## Algoritmo: corte en producción

1. Anotar la versión de PHP del sitio y el comando del cron en hPanel.
2. Cambiar el sitio a PHP 8.4 **con la 1.9.2 aún desplegada** (Laravel 12 corre
   en 8.4) y comprobar `/up`, `/` y una lista existente.
3. Publicar el release; el workflow despliega con el binario 8.4.
4. Actualizar el binario del cron si apunta a una versión fija.
5. Comprobar `/up`, la lista anotada, una escritura con un marcador propio y la
   PWA instalada.

El sitio ya corre PHP 8.4 con la 1.9.2 y el cron usa el binario 8.4 (hecho el
2026-12-30); quedan los pasos 3 y 5.

Vuelta atrás: primero `gh workflow run deploy.yml --ref 1.9.2 -f ref=1.9.2`
(usa su propio workflow y despliega la 1.9.2); el sitio se queda en 8.4. Solo si
el fallo es de PHP, bajar además el sitio a 8.2 y devolver el cron.

## Decisiones

| Decisión                                                         | Descartado y por qué                                                |
| ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| Pest 4 y PHPUnit 12                                              | Pest 5 y PHPUnit 13: Laravel 13 no los recomienda todavía           |
| Un solo salto (PHP, Laravel y dependencias) en commits separados | Versión intermedia sobre 8.4 con Laravel 12: otro release sin valor |
| PHP del hosting antes que el código                              | Cambiar ambos a la vez: ventana con la app rota                     |
| `platform.php` 8.4.1                                             | Quitarlo: un PHP local más nuevo volvería a colar paquetes          |
| `session.serialization` en `json`                                | Mantener `php`: no se guardan objetos ni hay login                  |

## Novedades de Laravel 13

| Novedad                         | Resultado    | Motivo                                                         |
| ------------------------------- | ------------ | -------------------------------------------------------------- |
| `serializable_classes` en caché | Aplicar      | Endurece; la caché solo guarda contadores                      |
| Sesión en `json`                | Aplicar      | Endurece; ver decisiones                                       |
| `PreventRequestForgery`         | Viene activo | No hay referencias al nombre antiguo ni rutas web de escritura |
| Atributos PHP (`Fillable`, `Signature`, `Description`…) | Aplicar | Configuración junto a la clase, como en el esqueleto 13 |
| Recursos JSON:API               | Descartar    | Rompería el contrato de la API                                 |
| SDK de IA, búsqueda vectorial   | Descartar    | Dependencia de ejecución nueva; pide PostgreSQL                |
| Enrutado de colas               | Descartar    | No hay colas                                                   |
| `#[RouteKey]` | Aplicar | Mismo criterio que los demás atributos |
| `failOnUnknownFields` | Aplicar fuera de producción | Detecta campos sobrantes sin cambiar el contrato |
| `#[Refreshes]`, `#[Touches]` | Descartar | Añaden consultas o escrituras duplicadas |
| `#[Middleware]` en controladores | Descartar | Los límites se ven juntos en las rutas |
| `StopOnFirstFailure` | Descartar | Rompería los errores por campo |
| `Cache::touch` | Descartar | No hay uso |

## Contrato de interfaz

API, rutas, códigos de error y comandos Artisan sin cambios (FR-4).

## Riesgos

| Riesgo                                                  | Mitigación                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Symfony 8 o Laravel 13 cambian cabeceras, 404 o límites | Los cubren los tests actuales; no se modifican para que pasen sin justificarlo |
| PHPUnit 12 rompe la configuración o aserciones          | Actualizar `phpunit.xml`; el número de tests no puede bajar de 298             |
| Pint 1.33 reformatea código                             | Commit aparte                                                                  |
| Descargas de GitHub muy lentas desde la máquina local   | Límite de tiempo amplio; instalar en segundo plano                             |
| El CSS compilado cambia porque escanea vistas de `vendor/` | Comparar el hash con el build anterior |
| Composer local 2.9.5                                    | Actualizarlo antes de empezar (requiere `sudo`)                                |

## Verificación

`php artisan test`, `pnpm exec playwright test`, `vendor/bin/pint --test`,
`vendor/bin/phpstan analyse`, `composer audit --locked` sin ignorados,
`composer outdated --direct` sin más pendientes que las mayores no recomendadas, CI en verde y los pasos
del corte comprobados en producción.

## Cobertura

| FR        | Parte                                            |
| --------- | ------------------------------------------------ |
| 1, 3      | Workflows, hosting, corte                        |
| 2         | Dependencias                                     |
| 4         | Verificación                                     |
| 5         | Sin migraciones; comprobación de lista existente |
| 6         | Sin cambios de front ni de `sw.js`; paso 5       |
| 7, 11, 12 | Versiones resueltas, auditoría, documentación    |
| 8, 9      | Tabla de novedades                               |
| 10        | Casos límite del corte                           |
