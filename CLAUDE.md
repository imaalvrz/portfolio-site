# portfolio-site

Sitio portfolio: Next.js (App Router, todo estático), next-intl (es/en), MDX y Tailwind 4.
El plan es privado y sus decisiones están cerradas; cada paso tiene su spec en `docs/superpowers/specs/`.

## Comandos
- `pnpm dev` (puerto 3001: la API local ocupa el 3000) · `pnpm build` · `pnpm start`
- `pnpm lint` · `pnpm format` · `pnpm typecheck` · `pnpm test` (un archivo: `pnpm vitest run <archivo>`)

## Mapa
- `src/app/[locale]` — rutas. `src/i18n` — idiomas. `messages/` — textos cortos.
- `src/content/<proyecto>/<idioma>.mdx` — case studies.
- `src/config` — variables públicas (Zod) y cabeceras.

## Reglas
- Este repo es público: nada privado, ni secretos. Todo `NEXT_PUBLIC_*` llega al navegador.
- Todas las páginas son estáticas. La lógica de las demos va sin React; los hooks devuelven uniones discriminadas; la vista no llama a la API.
- Colores, tamaños y espacios salen de los tokens de `src/app/globals.css`. Son provisorios: el sitio no se publica con ellos.
- Toda cifra lleva fecha y commit de la corrida. No se estiman ni se redondean a favor.
- Zod en cada borde: variables, respuestas de la API y mensajes de los marcos. Los schemas de la API se copian con su commit de origen.
- Tests por riesgo: A en vista, B en lógica, C (TDD estricto) en la entrada y los mensajes de Despacho.
- Una rama y un PR por paso, squash merge con `checks` en verde. Conventional Commits.
- Dependencias nuevas: preguntar. No subir TypeScript a 7: `eslint-config-next` pide menos de 6.1.
