# Paso 4: entrada y mensajes de Despacho

**Para qué:** que la dueña y el técnico se vean lado a lado sobre el mismo sandbox, sin que el visitante entre dos veces, y que recargar un marco o perder una sesión no rompa la demo.

Maneja refresh tokens: nivel C, y el merge espera la lectura de Imanol.

## Enfoque
Dos piezas sin React:
- **Entrada** (`entry.ts`): Turnstile → sesión de demo → sandbox. Una por pestaña, y nunca dos pedidos en vuelo: cada entrada anula las sesiones de la anterior.
- **Demo** (`despacho-demo.ts`): los marcos, los mensajes, la recuperación y el final.

Descartado: crear los marcos con el clic y pedir la sesión en paralelo. Se gana algo de tiempo, pero con la demo llena se bajan dos apps para nada, y si la entrada demora más de 5 s cada marco muestra la suya.

## Reglas
| Regla | Cómo |
| --- | --- |
| Se escucha antes de crear los marcos | El estado `open`, que los crea, llega después de escuchar |
| Un mensaje entra solo si viene de la ventana de un marco y del origen exacto de la app | Lo demás se ignora |
| Las sesiones salen solo hacia ese origen, y se olvidan al mandarlas | Nunca `*`, nunca en la URL |
| Cada marco recibe solo lo suyo | Dueña en uno, primer técnico en el otro; en un solo marco, los dos |
| Un segundo `ready` es un marco recargado | Entrada nueva para todos |
| Los avisos se juntan 1 s, y durante una entrada no se pide otra | Un estado `recovering`, con los marcos tapados |
| Tope de 3 entradas automáticas por demo | Después, `ended` |
| Un marco que no avisa en 20 s | `unopened`: se cierran los dos |
| La demo termina 30 s antes que el sandbox | Si no, cada app ofrece su propia entrada y los marcos se separan |

**El final se calcula con dos fechas del servidor,** no contra el reloj del visitante, que puede estar corrido: lo que va del vencimiento del acceso (10 minutos) al del sandbox.

**El token de demo** vive en memoria y se usa 29 de sus 30 minutos. Pasados, hay otro Turnstile y el sandbox es nuevo: se avisa que la demo volvió a empezar.

## Tareas
| Tarea | Test | Modelo · esfuerzo · por qué |
| --- | --- | --- |
| Contratos y cliente | C | Opus · high · tokens |
| Turnstile y entrada | C | Opus · high · tokens y carreras |
| Demo | C | Opus · high · anula sesiones si se equivoca |
| Vista de los marcos | A | Sonnet · medium |

## Terminado cuando
Cada regla y cada falla tiene su test, y dos marcos con la app local comparten sandbox.
