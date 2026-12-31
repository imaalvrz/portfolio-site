import type { Ref } from 'react';

interface Props {
  url: string;
  title: string;
  ref?: Ref<HTMLIFrameElement>;
}

// Con lugar, la app se ve del tamaño de un teléfono; en una pantalla angosta ocupa todo el ancho.
export function AppFrame({ url, title, ref }: Props) {
  return (
    <iframe
      ref={ref}
      src={url}
      title={title}
      className="mt-block h-app-narrow w-full rounded-card border border-line md:h-phone-tall md:max-w-phone"
    />
  );
}
