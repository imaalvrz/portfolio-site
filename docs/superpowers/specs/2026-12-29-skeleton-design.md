# Paso 1: esqueleto

**Para qué:** una base donde `/es` y `/en` salen estáticas y el CI frena lo que no compila.

## Enfoque
- `next/root-params` para leer el idioma: evita `setRequestLocale` en cada página. Descartado: `localePrefix: as-needed`, porque el mismo enlace cambiaría de idioma según quién lo abre.
- CSP armada desde las variables: un marco que no está configurado queda bloqueado. Sin nonce, para no perder las páginas estáticas.
- La paleta de fábrica de Tailwind se apaga: usar un color que no es un token no hace nada.

## Tareas
| Tarea | Test | Modelo · esfuerzo · por qué |
| --- | --- | --- |
| Herramientas, idiomas y MDX | A | Sonnet · medium · cableado |
| Variables y cabeceras | B | Sonnet · medium · lógica chica |
| CI | A | Sonnet · medium · copia del monorepo |

## Terminado cuando
Lint, typecheck, tests y build en verde; el build lista como estáticas las rutas de los dos idiomas; `/` redirige según el navegador; una ruta desconocida da 404 en su idioma.

## Lo que salió al construir
- **ESLint 9.39.5, no 10.17.0.** Tres plugins de `eslint-config-next` 16.5.3 declaran soporte hasta la 9.
- **El 404 necesita JavaScript.** Responde 404, pero Next manda el HTML vacío y lo dibuja en el navegador. Es el patrón que documenta next-intl. La alternativa, `global-not-found`, es experimental y no sabe el idioma.
