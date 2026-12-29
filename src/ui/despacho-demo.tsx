'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import type { DemoState } from '@/demo/despacho/despacho-demo';
import { useDespachoDemo } from '@/demo/despacho/use-despacho-demo';
import { useServerGate } from '@/demo/use-server';
import { AppFrame } from './app-frame';
import { DemoButton, DemoPanel } from './demo-panel';

const frames = { two: ['owner', 'technician'], one: ['both'] } as const;

export function DespachoDemo({ url }: { url: string }) {
  return (
    <DemoPanel slug="despacho" gate={useServerGate()}>
      <Frames url={url} />
    </DemoPanel>
  );
}

function useStatusText(state: DemoState): string | undefined {
  const t = useTranslations('demo.despacho');
  switch (state.status) {
    case 'idle':
    case 'entering':
      return t('entering');
    case 'open':
      return state.restarted ? t('restarted') : undefined;
    case 'failed': {
      const { failure } = state;
      const seconds = 'retryAfterSeconds' in failure ? failure.retryAfterSeconds : undefined;
      // Sin el dato, `0` muestra el texto sin tiempo.
      const minutes = Math.ceil((seconds ?? 0) / 60);
      return t(`failure.${failure.kind}`, { minutes });
    }
    case 'ended':
      return t(`ended.${state.reason}`);
    default:
      return t(state.status);
  }
}

function Frames({ url }: { url: string }) {
  const t = useTranslations('demo');
  const { state, attach, start } = useDespachoDemo(url);
  const text = useStatusText(state);
  const root = useRef<HTMLDivElement>(null);
  const isRecovering = state.status === 'recovering';
  const isClosed = ['failed', 'unopened', 'ended'].includes(state.status);

  // Si el foco estaba en un marco que se cerró, vuelve acá y no al principio de la página.
  useEffect(() => {
    if (isClosed && document.activeElement === document.body) {
      root.current?.focus({ preventScroll: true });
    }
  }, [isClosed]);

  const canRetry = isClosed && !(state.status === 'failed' && state.failure.kind === 'unsupported');

  return (
    <div ref={root} tabIndex={-1}>
      <div role="status">
        {text && <p className="mt-block max-w-prose rounded-card bg-surface-raised p-4">{text}</p>}
      </div>
      {canRetry && (
        <DemoButton
          label={t(state.status === 'ended' ? 'despacho.again' : 'retry')}
          onPress={() => {
            // El botón desaparece: el foco se queda en la demo.
            root.current?.focus({ preventScroll: true });
            start();
          }}
        />
      )}
      {(state.status === 'open' || isRecovering) && (
        // Tapados mientras se recupera: entrar desde un marco abriría otro sandbox.
        <div
          inert={isRecovering}
          className={`flex flex-col gap-4 md:flex-row ${isRecovering ? 'invisible' : ''}`}
        >
          {frames[state.mode].map((who, index) => (
            <figure key={who} className="mt-block w-full min-w-0 md:max-w-phone">
              <figcaption className="font-semibold">{t(`despacho.frame.${who}`)}</figcaption>
              <AppFrame
                url={url}
                title={t('despacho.frameTitle', { who: t(`despacho.frame.${who}`) })}
                ref={(element) => attach(index, element?.contentWindow ?? null)}
              />
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
