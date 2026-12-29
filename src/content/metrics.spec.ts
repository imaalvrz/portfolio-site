import { describe, expect, it } from 'vitest';
import { findMetric, metrics, type Metric } from './metrics';

const all: [string, Metric][] = Object.entries(metrics);

describe('metrics', () => {
  it.each(all)('%s lleva una fecha real y commits válidos', (_id, metric) => {
    expect(new Date(`${metric.date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(metric.date);
    for (const commit of metric.commits) expect(commit).toMatch(/^[0-9a-f]{7}$/);
  });

  it.each(all)('%s muestra los mismos números en los dos idiomas', (_id, { value, caveat }) => {
    const digits = (text = '') => text.match(/\d+/g);
    expect(digits(value.es)).toEqual(digits(value.en));
    expect(digits(caveat?.es)).toEqual(digits(caveat?.en));
  });

  it('un id que no existe corta el build', () => {
    expect(() => findMetric('toString')).toThrow('toString');
  });
});
