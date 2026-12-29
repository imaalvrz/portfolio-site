'use client';

import { useEffect, useRef } from 'react';

interface Props {
  url: string;
  title: string;
  autoFocus?: boolean;
}

// Con lugar, la app se ve del tamaño de un teléfono; en una pantalla angosta ocupa todo el ancho.
export function AppFrame({ url, title, autoFocus }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus({ preventScroll: true });
  }, [autoFocus]);
  return (
    <iframe
      ref={ref}
      src={url}
      title={title}
      className="mt-block h-app-narrow w-full rounded-card border border-line md:h-phone-tall md:w-phone"
    />
  );
}
