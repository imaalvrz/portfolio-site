interface Props {
  url: string;
  title: string;
}

// Con lugar, la app se ve del tamaño de un teléfono; en una pantalla angosta ocupa todo el ancho.
export function AppFrame({ url, title }: Props) {
  return (
    <iframe
      src={url}
      title={title}
      className="mt-block h-app-narrow w-full rounded-card border border-line md:h-phone-tall md:w-phone"
    />
  );
}
