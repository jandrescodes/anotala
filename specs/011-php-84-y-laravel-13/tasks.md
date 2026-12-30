# Tasks — Spec 011

Tareas de <30 min, ordenadas por dependencia. Los FR salen de `spec.md`.

**Puerta de cada tarea:** `php artisan test` en verde, sin eliminar aserciones ni
bajar de 298 tests.

- [x] T1. Comprobar el entorno: Composer 2.10+ (`sudo composer self-update`),
      PHP local 8.4 y extensiones que exige Laravel 13. (FR-2)
      Done when: `composer --version` es 2.10+ y `composer audit --locked` sale 0.
- [x] T2. Actualizar el principio 1 de la constitución a PHP 8.4 y Laravel 13. (FR-1, FR-2)
      Done when: `grep -c "PHP 8.4, Laravel 13" docs/constitution.md` da 1.
- [x] T3. Actualizar `composer.json` y `composer.lock` a las versiones del plan,
      con `php: ^8.4`, `platform.php: 8.4.1` y sin `config.policy`. (FR-2, FR-7, FR-11, FR-12)
      Done when: `composer show laravel/framework` es 13.x, `phpunit` 12.x, `pest`
      4.x, `composer audit --locked` sale 0 sin ignorados y los tests pasan.
- [x] T4. Contrastar `config/`, `phpunit.xml`, `public/index.php` y `artisan` con
      el esqueleto 13 y aplicar solo lo necesario. (FR-2, FR-4)
      Done when: `php artisan about` y los tests corren sin avisos de obsolescencia.
- [x] T5. Añadir `serializable_classes => false` y sesión `serialization => json`,
      cada una con un test. (FR-9)
      Done when: ambos tests fallan sin el ajuste y pasan con él.
- [x] T5b. Declarar con atributos PHP la asignación masiva de los modelos y la
      firma y descripción de los comandos. (FR-9)
      Done when: no quedan `$fillable`, `$signature` ni `$description` en `app/` y
      los tests pasan.
- [x] T6. Formato y análisis con las versiones nuevas; el reformateo va en su
      propio commit. (FR-4)
      Done when: `vendor/bin/pint --test` y `vendor/bin/phpstan analyse` salen 0.
- [x] T7. Pasar CI y deploy a PHP 8.4 (binario `/opt/alt/php84/usr/bin/php`) y
      retirar el `ignore` de Pint en Dependabot. (FR-3)
      Done when: `grep -rnE '8\.2|php82|laravel/pint' .github` no devuelve nada.
- [x] T8. Correr `pnpm exec playwright test` y comparar el comportamiento. (FR-4, FR-6)
      Done when: toda la suite en verde y `git diff` sin cambios en `public/sw.js`
      ni `resources/`.
- [x] T9. Actualizar `README.md`, `AGENTS.md` y `docs/deploy.md`, incluido el
      corte, la vuelta atrás y el cron. (FR-8, FR-10, FR-12)
      Done when: `grep -rnE '8\.2|Laravel[ -]12|Pest(%20| )3' README.md AGENTS.md
docs/deploy.md playwright.config.js` solo devuelve la vuelta atrás.
- [x] T10. Registrar en `AGENTS.md` las novedades de Laravel 13
      aplicadas y descartadas, y las mayores no adoptadas. (FR-8, FR-12)
      Done when: la tabla con su motivo existe fuera de `specs/`.

- [x] T11. Probar el endurecimiento por comportamiento: un objeto en la caché
      `database` no vuelve como su clase y la sesión se escribe en JSON. (FR-9)
      Done when: cada test falla al revertir su ajuste.
- [x] T12. Probar con el almacén de producción el 429 y las cabeceras en 404, 422
      y 429. (FR-4)
      Done when: tests de RateLimiting y SecurityHeaders en verde.
- [x] T13. Usar `#[RouteKey('slug')]`, rechazar campos no declarados fuera de
      producción, ignorar en Dependabot Pest 5 y PHPUnit 13
      y corregir el comentario de `playwright.config.js`. (FR-9, FR-11)
      Done when: sin `getRouteKeyName` en `app/` y tests en verde.
- [x] T14. Comparar el CSS compilado con el de la 1.9.2. (FR-4, FR-6)
      Done when: hashes iguales, o la diferencia revisada y la decisión sobre
      `CACHE_VERSION` anotada.
      Resultado: CSS idéntico (`app-Chzi69Vt.css`, mismo sha256); `CACHE_VERSION`
      no cambia.

## Corte en producción

No son tareas: se comprueba al publicar, siguiendo `docs/deploy.md` (cambio de
versión de PHP), y no exige cambios en el repo. Ya hecho el 2026-12-30: sitio en
PHP 8.4 con la 1.9.2 y cron con el binario 8.4.

## Feature closeout

- [x] Suite completa en verde con los conteos registrados: `php artisan test`,
      `pnpm exec playwright test`, `vendor/bin/pint --test`,
      `vendor/bin/phpstan analyse` y `composer audit --locked`.
      Pest 306/306, Playwright 302/302, resto sin errores.
- [x] Validación SDD: `/sdd:validate` genera `validation.md`.
- [x] `docs/roadmap.md` actualizado.
- [x] `CHANGELOG.md`: entrada en `[Unreleased]`.
- [x] `AGENTS.md`: la próxima feature es `012`.

## Cobertura

| FR    | Tareas               |
| ----- | -------------------- |
| 1     | T2, despliegue       |
| 2     | T1, T2, T3, T4       |
| 3     | T7                   |
| 4     | T4, T6, T8, T12, T14 |
| 5     | despliegue           |
| 6     | T8, despliegue       |
| 7, 11 | T3                   |
| 8     | T9, T10              |
| 9     | T5, T5b, T11, T13    |
| 10    | T9, despliegue       |
| 12    | T3, T9, T10          |
