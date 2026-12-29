# Paso 3: demo de Guía

**Para qué:** que quien visita pruebe la app sin salir de la página, y que con el servidor dormido vea el video en vez de una pantalla en blanco.

## Enfoque
Dos piezas sin React, que Despacho reusa:
- **Monitor** (`server-monitor.ts`): consulta `/health` cada 3 s hasta que responde o pasan 2 minutos. Uno por pestaña.
- **Compuerta** (`server-gate.ts`): nace con el clic y traduce el monitor a lo que se ve.

Descartado: cargar el marco de una y que la app muestre su propia espera. Gasta EAS Hosting y no puede mostrar el video.

## Estados de la compuerta
| Estado | Cuándo |
| --- | --- |
| `idle` | Antes del clic |
| `preparing` | Clic, y el servidor no respondió hace menos de un minuto |
| `waking` | 20 s de espera: aviso y video |
| `awake` | Respondió después de `waking`: el visitante decide cuándo entrar |
| `passed` | Se abre la demo |
| `down` | 2 minutos sin respuesta: reintentar y video |
| `offline` | El navegador no tiene red. Al volver, sigue sola |

Un 502 o 503 suelto cuenta como espera: Render también los da al despertar.

**Al grabar el video** faltan su descripción en texto y decidir cómo no mostrarlo dos veces: hoy lo pondrían la página y el panel de espera.

## Tareas
| Tarea | Test | Modelo · esfuerzo · por qué |
| --- | --- | --- |
| Monitor y compuerta | B, con reloj falso | Opus · medium · tiempos y cortes |
| Panel, marco y video | A | Sonnet · medium · vista |
| Enlace a OpenAPI | A | Sonnet · medium · vista |

## Terminado cuando
Cada estado tiene su test y se provoca en el navegador; sin `NEXT_PUBLIC_GUIA_URL` no hay botón.
