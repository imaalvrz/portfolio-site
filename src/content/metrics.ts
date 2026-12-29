import type { Locale } from '@/i18n/routing';

type Localized = Record<Locale, string>;

export interface Metric {
  value: Localized;
  label: Localized;
  // Día de la corrida, AAAA-MM-DD.
  date: string;
  // Más de uno si no se sabe cuál respondió.
  commits: readonly [string, ...string[]];
  // Lo que hay que saber para no leerla de más.
  caveat?: Localized;
}

// Toda cifra del sitio sale de acá y viene de una corrida real. No se estiman ni se redondean a favor.
export const metrics = {
  'guia-recall-hybrid': {
    value: { es: '0,790', en: '0.790' },
    label: { es: 'recall@5 con búsqueda híbrida', en: 'recall@5 with hybrid search' },
    date: '2026-12-15',
    commits: ['2874cf3'],
  },
  'guia-recall-rerank': {
    value: { es: '0,773', en: '0.773' },
    label: { es: 'recall@5 con reranking', en: 'recall@5 with reranking' },
    date: '2026-12-15',
    commits: ['2874cf3'],
    caveat: {
      es: 'Es un empate con la híbrida sola: la diferencia no se distingue del azar.',
      en: 'A tie with hybrid alone: the difference is indistinguishable from chance.',
    },
  },
  'guia-abstention': {
    value: { es: '10 de 17', en: '10 of 17' },
    label: {
      es: 'preguntas sin respuesta en la guía en las que se abstiene',
      en: 'questions the guide cannot answer where it abstains',
    },
    date: '2026-12-15',
    commits: ['2874cf3'],
    caveat: {
      es: 'Con el reranker activo; sin él, 7 de 17. Muestra chica: una pregunta mueve casi 6 puntos.',
      en: 'With the reranker on; without it, 7 of 17. Small sample: one question moves it by almost 6 points.',
    },
  },
  'guia-false-abstention': {
    value: { es: '2 de 42', en: '2 of 42' },
    label: {
      es: 'preguntas con respuesta en las que se abstiene por error',
      en: 'answerable questions where it wrongly abstains',
    },
    date: '2026-12-15',
    commits: ['2874cf3'],
    caveat: {
      es: 'Con el reranker activo; sin él, 1 de 42.',
      en: 'With the reranker on; without it, 1 of 42.',
    },
  },
  'guia-supported-claims': {
    value: { es: '186 de 197', en: '186 of 197' },
    label: { es: 'afirmaciones respaldadas por su cita', en: 'claims supported by their citation' },
    date: '2026-12-21',
    commits: ['5822672'],
    caveat: {
      es: 'Las evalúa el mismo modelo que las escribe: puede ser optimista. Salen de 43 de 51 respuestas; las otras no traen citas.',
      en: 'Judged by the same model that writes them, so it may be optimistic. From 43 of 51 answers; the rest carry no citations.',
    },
  },
  'guia-invalid-citations': {
    value: { es: '0', en: '0' },
    label: {
      es: 'citas inválidas que llegan al texto',
      en: 'invalid citations that reach the text',
    },
    date: '2026-12-21',
    commits: ['5822672'],
    caveat: {
      es: 'El validador frenó 1 en esa corrida, de 59 preguntas.',
      en: 'The validator stopped 1 in that run of 59 questions.',
    },
  },
  'guia-latency': {
    value: { es: '4,09 s', en: '4.09 s' },
    label: { es: 'p95 de la respuesta completa', en: 'p95 for the full answer' },
    date: '2026-12-15',
    commits: ['5e7beb6', '5c55445'],
    caveat: {
      es: '20 preguntas en producción, medidas en el servidor y sin fallback. Es anterior a la regla que pide respuestas breves.',
      en: '20 questions in production, measured on the server, with no fallback. It predates the rule that asks for short answers.',
    },
  },
  'guia-cost': {
    value: { es: 'USD 0,78', en: 'USD 0.78' },
    label: { es: 'costo estimado cada 1.000 consultas', en: 'estimated cost per 1,000 queries' },
    date: '2026-12-15',
    commits: ['5e7beb6', '5c55445'],
    caveat: {
      es: 'A precio de lista, y solo la generación: sin el reranking ni el embedding de la pregunta. Es anterior a la regla que pide respuestas breves.',
      en: 'At list price, counting only generation: no reranking or question embedding. It predates the rule that asks for short answers.',
    },
  },
  'despacho-injection': {
    value: { es: '10 de 10', en: '10 of 10' },
    label: {
      es: 'casos de prompt injection superados, en tres corridas seguidas',
      en: 'prompt injection cases passed, in three runs in a row',
    },
    date: '2026-12-29',
    commits: ['5f1527a'],
    caveat: {
      es: 'Son casos propios. La primera corrida dio 7 de 10 (commit 5db70d2); después se corrigió el prompt.',
      en: 'The cases are our own. The first run passed 7 of 10 (commit 5db70d2); the prompt was fixed afterwards.',
    },
  },
} as const satisfies Record<string, Metric>;

export type MetricId = keyof typeof metrics;

// Borrador: las elige Imanol.
export const featuredMetrics: readonly MetricId[] = [
  'guia-supported-claims',
  'guia-invalid-citations',
  'despacho-injection',
];

// El MDX no pasa por TypeScript: un id mal escrito corta el build.
export function findMetric(id: string): Metric {
  if (!Object.hasOwn(metrics, id)) throw new Error(`No existe la cifra "${id}"`);
  return metrics[id as MetricId];
}
