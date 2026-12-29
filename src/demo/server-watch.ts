import type { ServerMonitor } from './server-monitor';

export interface Page {
  isVisible: () => boolean;
  isOnline: () => boolean;
  // Avisa cuando cambia cualquiera de las dos.
  listen: (onChange: () => void) => () => void;
}

export interface ServerWatch {
  // Mantiene despierta la comprobación mientras alguien la mire. `isWaiting` dice si hay un
  // visitante esperando: en ese caso sigue aunque la página esté oculta.
  watch: (isWaiting?: () => boolean) => () => void;
}

// Despierta la API mientras se lee la página. Oculta y sin nadie esperando, no hace pedidos.
export function createServerWatch(monitor: ServerMonitor, page: Page): ServerWatch {
  const watchers = new Set<{ isWaiting: () => boolean }>();
  let unlisten: (() => void) | undefined;

  function sync(): void {
    if (!page.isOnline()) return monitor.setOnline(false);
    if (!page.isVisible() && ![...watchers].some(({ isWaiting }) => isWaiting())) {
      return monitor.stop();
    }
    monitor.setOnline(true);
    if (monitor.getState() === 'unknown') monitor.check();
  }

  return {
    watch(isWaiting = () => false) {
      const watcher = { isWaiting };
      watchers.add(watcher);
      unlisten ??= page.listen(sync);
      sync();
      return () => {
        watchers.delete(watcher);
        if (watchers.size > 0) return sync();
        unlisten?.();
        unlisten = undefined;
        monitor.stop();
      };
    },
  };
}
