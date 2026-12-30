# Spec 011 — PHP 8.4 y Laravel 13

**Status:** implemented ✅

## Context and goal

PHP 8.2 deja de recibir parches de seguridad el 31 de diciembre de 2026 y
Laravel 12 el 24 de febrero de 2027. Además, seguir en PHP 8.2 mantiene
herramientas de desarrollo en versiones viejas y obliga a ignorar un aviso de
seguridad. Esta feature lleva la app a PHP 8.4 y Laravel 13 en desarrollo, CI y
producción, sin cambiar lo que ve o hace quien la usa, y aprovecha solo las
novedades de Laravel 13 que le aporten algo.

## Users / actors

Quien usa las listas (no debe notar el cambio) y quien mantiene el proyecto.

## User stories

- U1: Como usuario quiero que mis listas sigan funcionando igual después de la
  actualización.
- U2: Como mantenedor quiero una plataforma con soporte de seguridad.
- U3: Como mantenedor quiero saber qué novedades de Laravel 13 se aplicaron, cuáles
  no y por qué.

## Functional requirements (EARS acceptance criteria)

- FR-1: THE SYSTEM shall ejecutarse en producción sobre PHP 8.4.
- FR-2: THE SYSTEM shall ejecutarse sobre Laravel 13.
- FR-3: THE SYSTEM shall ejecutar en CI y en el despliegue la misma versión menor
  de PHP que producción.
- FR-4: THE SYSTEM shall conservar el comportamiento de la última versión
  publicada antes de la migración en la interfaz, la API, los límites de
  peticiones, las cabeceras de seguridad y los comandos de mantenimiento.
- FR-5: THE SYSTEM shall conservar los datos de las listas existentes.
- FR-6: WHEN un dispositivo con la app instalada o una lista abierta vuelve a
  conectarse tras el despliegue, THE SYSTEM shall seguir mostrando sus listas sin
  que el usuario tenga que reinstalar la app ni borrar datos.
- FR-7: THE SYSTEM shall pasar la auditoría de dependencias sin avisos ignorados.
- FR-8: THE SYSTEM shall documentar cada novedad de Laravel 13 evaluada como
  aplicada o descartada, con su motivo.
- FR-9: WHERE una novedad de Laravel 13 mejora la seguridad, la fiabilidad o el
  mantenimiento de la app sin añadir dependencias de ejecución ni exigir colas,
  WebSockets o procesos persistentes, THE SYSTEM shall aplicarla.
- FR-10: IF la app no responde correctamente después del corte en producción,
  THEN THE SYSTEM shall volver a la versión anterior de la app sobre PHP 8.4, y
  solo si el fallo es de PHP volver además a PHP 8.2.
- FR-11: THE SYSTEM shall usar, en cada dependencia de PHP, la versión mayor que
  recomienda Laravel 13 en su esqueleto y su guía de actualización, en su última
  versión estable.
- FR-12: WHERE Laravel 13 no recomienda versión para una dependencia de PHP, THE
  SYSTEM shall usar la última estable compatible con las recomendadas.

## Non-functional requirements

- El corte en producción admite una interrupción breve, de 15 minutos como máximo.
- La constitución se actualiza (principio 1) antes de cambiar el código.
- La documentación que nombra versiones, requisitos o pasos de despliegue queda
  al día.

## Edge cases

- El despliegue falla después de cambiar PHP en el hosting.
- El `php` de consola del servidor, que usa el cron, es distinto del PHP del sitio
  y anterior al que exige Laravel 13.
- Una pestaña abierta antes del corte envía una escritura durante la interrupción.
- El entorno local tiene una versión menor de PHP distinta de la de producción.

## Out of scope

- Funciones nuevas visibles para el usuario.
- Migrar los tests de navegador a `pest-plugin-browser`.
- Novedades que exijan colas, WebSockets, procesos persistentes o dependencias de
  ejecución nuevas.
- Actualizar Node, pnpm o las dependencias del front.
- CSP y subida de PHP más allá de 8.4.

## Completion criteria

Todos los FR verificados; tests, navegador, análisis estático, formato y auditoría
en verde; producción respondiendo sobre PHP 8.4 y una lista existente comprobada
antes y después del corte.

## Open questions

Ninguna.
