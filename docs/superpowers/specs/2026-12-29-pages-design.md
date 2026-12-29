# Paso 2: páginas y datos

**Para qué:** recorrer el sitio entero en los dos idiomas, con lugar para el texto que falta y cifras que no se pueden publicar sin su corrida.

## Enfoque
- **Cifras en `src/content/metrics.ts`, no en los mensajes.** El tipo exige fecha, commit y los dos idiomas; el MDX las pide por id y un id que no existe corta el build. Descartado: escribirlas en cada MDX, porque el español y el inglés se separan.
- **Despacho no tiene página hasta tener demo:** se genera solo con `NEXT_PUBLIC_DESPACHO_URL`. Sin ella, su tarjeta dice "En desarrollo" y no enlaza.
- **Lo que falta no se ve:** correo, LinkedIn y CV salen de `src/content/profile.ts`; sin dato, no hay enlace.

## Tareas
| Tarea | Test | Modelo · esfuerzo · por qué |
| --- | --- | --- |
| Cifras tipadas y su componente | B | Sonnet · medium · lógica chica |
| Home, proyecto y CV | A | Sonnet · medium · vista |
| Canonical, `hreflang`, sitemap y robots | B | Sonnet · medium · lógica chica |

## Decisiones del agente
- Las cifras destacadas de la home, los TL;DR y las etiquetas son un borrador: los elige Imanol.
- "Mobile engineering" no aparece hasta que haya métricas medidas.

## Falta
Correo, LinkedIn, CV en PDF y el texto de los case studies.

## Terminado cuando
Se recorren las rutas en los dos idiomas; una cifra sin commit no compila; el sitemap lista solo páginas que existen.
