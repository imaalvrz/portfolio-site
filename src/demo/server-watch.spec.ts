import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServerMonitor } from './server-monitor';
import { createServerWatch } from './server-watch';

function setup({ visible = true, online = true } = {}) {
  let change = () => {};
  const page = { visible, online };
  const probe = vi.fn(() => Promise.reject(new Error('dormido')));
  const monitor = createServerMonitor(probe);
  const { watch } = createServerWatch(monitor, {
    isVisible: () => page.visible,
    isOnline: () => page.online,
    listen(onChange) {
      change = onChange;
      return () => (change = () => {});
    },
  });
  const set = (next: Partial<typeof page>) => {
    Object.assign(page, next);
    change();
  };
  return { watch, set, probe, monitor };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('precalentamiento', () => {
  it('comprueba con la página a la vista, y para al ocultarla', () => {
    const { watch, set, monitor } = setup();
    watch();
    expect(monitor.getState()).toBe('checking');
    set({ visible: false });
    expect(monitor.getState()).toBe('unknown');
    set({ visible: true });
    expect(monitor.getState()).toBe('checking');
  });

  it('oculta, sigue si alguien espera', () => {
    const { watch, set, monitor } = setup();
    watch(() => true);
    set({ visible: false });
    expect(monitor.getState()).toBe('checking');
  });

  it('si vuelve la red con la página oculta, no hace pedidos hasta que se la mire', () => {
    const { watch, set, probe, monitor } = setup({ visible: false, online: false });
    watch();
    set({ online: true });
    expect(probe).not.toHaveBeenCalled();
    set({ visible: true });
    expect(monitor.getState()).toBe('checking');
  });

  it('solo el último que mira corta la comprobación', () => {
    const { watch, monitor } = setup();
    const leaveFirst = watch();
    const leaveLast = watch();
    leaveFirst();
    expect(monitor.getState()).toBe('checking');
    leaveLast();
    expect(monitor.getState()).toBe('unknown');
  });
});
