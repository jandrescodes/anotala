# Validation — Spec 011

**Date:** 2026-12-30

Verificado sobre el árbol de trabajo con PHP 8.4.29 y Laravel 13.50.0: Pest 306/306
(1624 aserciones; también sin `.env`, solo con las credenciales de la base de
datos), Playwright 302/302, Pint y PHPStan sin errores, `composer validate
--strict` correcto y `composer audit --locked` sin avisos.

## FR

| FR    | Resumen                          | Evidencia                                                             | Resultado           |
| ----- | -------------------------------- | --------------------------------------------------------------------- | ------------------- |
| FR-1  | Producción en PHP 8.4            | `/up` responde 200 con `x-powered-by: PHP/8.4.29`                     | PASS                |
| FR-2  | Laravel 13                       | `artisan about`: 13.50.0                                              | PASS                |
| FR-3  | Misma versión en CI y deploy     | `ci.yml` y `deploy.yml` en 8.4; sin referencias a 8.2 en `.github`    | PASS (desviación 1) |
| FR-4  | Mismo comportamiento             | Pest, Playwright, 429 con el almacén `database`, cabeceras en errores | PASS                |
| FR-5  | Datos conservados                | Sin migraciones ni cambios en `database/`                             | PASS (desviación 2) |
| FR-6  | La PWA sigue funcionando         | `public/sw.js` sin cambios y CSS idéntico al de la 1.9.2              | PASS (desviación 2) |
| FR-7  | Auditoría sin ignorados          | `composer audit --locked`; sin `config.policy`                        | PASS                |
| FR-8  | Novedades documentadas           | Tabla en `AGENTS.md`                                                  | PASS                |
| FR-9  | Novedades útiles aplicadas       | `HardeningConfigTest`, atributos, `RouteKey`, `failOnUnknownFields`   | PASS                |
| FR-10 | Vuelta atrás                     | Pasos en `docs/deploy.md`                                             | PASS (desviación 3) |
| FR-11 | Versiones que recomienda Laravel | `composer outdated --direct`: solo Pest 5, su plugin y PHPUnit 13     | PASS                |
| FR-12 | Resto de dependencias            | Última estable según `composer outdated --direct`                     | PASS                |

## Uncovered FRs

Ninguno.

## Completion criteria

- [x] Tests, navegador, análisis estático, formato y auditoría en verde.
- [x] Producción respondiendo sobre PHP 8.4.
- [x] Todos los FR verificados, con las desviaciones aceptadas.
- Lista existente comprobada antes y después del corte: desviación 2, se mira al
  publicar y no exige cambios en el repo.

## Verdict

**Cumplida**, con estas desviaciones aceptadas: lo que solo se puede ver al
publicar se comprueba entonces, sin más cambios en el repo.

1. **FR-3:** el CI aún no ha corrido con PHP 8.4; lo hace al subir los commits.
2. **FR-5 y FR-6:** la lista existente y la PWA instalada se comprueban al
   desplegar.
3. **FR-10:** la vuelta atrás no se ha ensayado.

## Notes

- Una corrida de Playwright dio 301/302 porque Pest se ejecutaba a la vez contra
  la misma base de datos; repetida sola, 302/302. No correr ambas en paralelo.
- El workflow del tag 1.9.2 usa el `php` 8.2 de consola del servidor.

## Updated files

- `docs/roadmap.md`
- `docs/schema.md`: sin cambios (no hay migraciones nuevas).
