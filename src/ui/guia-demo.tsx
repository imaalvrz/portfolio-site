'use client';

import { useTranslations } from 'next-intl';
import { useServerGate } from '@/demo/use-server';
import { DemoPanel } from './demo-panel';
import { AppFrame } from './app-frame';

export function GuiaDemo({ url }: { url: string }) {
  const t = useTranslations('demo');
  const gate = useServerGate();
  return (
    <DemoPanel slug="guia" gate={gate}>
      <AppFrame url={url} title={t('frame.guia')} autoFocus />
    </DemoPanel>
  );
}
