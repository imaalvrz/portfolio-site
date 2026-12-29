import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { findMetric } from '@/content/metrics';

export function MetricList({ ids }: { ids: readonly string[] }) {
  const t = useTranslations('metrics');
  const format = useFormatter();
  const locale = useLocale();
  return (
    <dl className="mt-block grid gap-4 md:grid-cols-2">
      {ids.map((id) => {
        const { value, label, date, commits, caveat } = findMetric(id);
        return (
          <div key={id} className="flex flex-col rounded-card bg-surface-raised p-4">
            <dt className="order-2">{label[locale]}</dt>
            <dd className="order-1 text-heading font-semibold">{value[locale]}</dd>
            <dd className="order-3 mt-2 text-small text-ink-muted">
              {caveat && <p>{caveat[locale]}</p>}
              <p>
                {t('run', {
                  date: format.dateTime(new Date(`${date}T00:00:00Z`), {
                    dateStyle: 'medium',
                    timeZone: 'UTC',
                  }),
                  commits: commits.join(' / '),
                })}
              </p>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
