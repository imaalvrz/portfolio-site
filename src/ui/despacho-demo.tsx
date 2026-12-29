'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DemoState } from '@/demo/despacho/despacho-demo';
import { useDespachoDemo } from '@/demo/despacho/use-despacho-demo';
import { useServerGate } from '@/demo/use-server';
import { AppFrame } from './app-frame';
import { DemoButton, DemoPanel } from './demo-panel';

const frames = { two: ['owner', 'technician'], one: ['both'] } as const;

export function DespachoDemo({ url }: { url: string }) {
  const gate = useServerGate();
  const [attempt, setAttempt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const focusRoot = useCallback(() => root.current?.focus({ preventScroll: true }), []);

  return (
    <div ref={root} tabIndex={-1}>
      <DemoPanel slug="despacho" gate={gate}>
        <Frames
          // Cada intento es una demo nueva, y empieza cuando la compuerta vuelve a pasar.
          key={attempt}
          url={url}
          focusRoot={focusRoot}
          onRestart={() => {
            focusRoot();
            gate.restart();
            setAttempt(attempt + 1);
          }}
        />
      </DemoPanel>
    </div>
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

interface FramesProps {
  url: string;
  focusRoot: () => void;
  onRestart: () => void;
}

function Frames({ url, focusRoot, onRestart }: FramesProps) {
  const t = useTranslations('demo');
  const { state, attach } = useDespachoDemo(url);
  const text = useStatusText(state);
  const isRecovering = state.status === 'recovering';
  const isClosed = ['failed', 'unopened', 'ended'].includes(state.status);

  // Si el foco estaba en un marco que se cerró o se tapó, queda en la demo y no en el principio de la
  // página.
  useEffect(() => {
    const { activeElement } = document;
    const isLost = activeElement === document.body || activeElement instanceof HTMLIFrameElement;
    if ((isClosed || isRecovering) && isLost) focusRoot();
  }, [isClosed, isRecovering, focusRoot]);

  const canRetry = isClosed && !(state.status === 'failed' && state.failure.kind === 'unsupported');

  return (
    <>
      <div role="status">
        {text && <p className="mt-block max-w-prose rounded-card bg-surface-raised p-4">{text}</p>}
      </div>
      {canRetry && (
        <DemoButton
          label={t(state.status === 'ended' ? 'despacho.again' : 'retry')}
          onPress={onRestart}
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
    </>
  );
}
