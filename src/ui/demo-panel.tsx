'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, type ReactNode } from 'react';
import type { ProjectSlug } from '@/content/projects';
import type { useServerGate } from '@/demo/use-server';
import { ProjectVideo } from './project-video';

interface Props {
  slug: ProjectSlug;
  gate: ReturnType<typeof useServerGate>;
  // La demo, una vez que el servidor respondió.
  children: ReactNode;
}

export function DemoButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className="mt-block inline-flex min-h-touch cursor-pointer items-center rounded-card bg-action px-4 text-on-action"
    >
      {label}
    </button>
  );
}

// La fachada y la espera, iguales para las dos demos.
export function DemoPanel({ slug, gate, children }: Props) {
  const t = useTranslations('demo');
  const { state, start, enter } = gate;
  const panel = useRef<HTMLDivElement>(null);
  const started = state !== 'idle';

  // El botón que se tocó desaparece: sin esto, el foco del teclado vuelve al principio de la página.
  useEffect(() => {
    if (started) panel.current?.focus();
  }, [started]);

  if (state === 'passed') return children;
  return (
    <div ref={panel} tabIndex={-1} className="mt-block rounded-card bg-surface-raised p-4">
      <div role="status">
        <p>{t(`gate.${state}`)}</p>
      </div>
      {state === 'idle' && <DemoButton label={t('start')} onPress={start} />}
      {state === 'awake' && <DemoButton label={t('enter')} onPress={enter} />}
      {state === 'down' && <DemoButton label={t('retry')} onPress={start} />}
      {(state === 'waking' || state === 'awake' || state === 'down' || state === 'offline') && (
        <ProjectVideo slug={slug} autoPlay={state === 'waking'} />
      )}
    </div>
  );
}
