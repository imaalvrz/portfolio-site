import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createServerGate, WAKING_AFTER_MS } from './server-gate';
import { createServerMonitor, FRESH_FOR_MS, UNRESPONSIVE_AFTER_MS } from './server-monitor';

// Un servidor que se despierta cuando el test lo dice.
function setup() {
  let awake = false;
  const probe = vi.fn((signal: AbortSignal) =>
    awake && !signal.aborted ? Promise.resolve() : Promise.reject(new Error('dormido')),
  );
  const monitor = createServerMonitor(probe);
  const gate = createServerGate(monitor);
  return { probe, monitor, gate, wake: () => (awake = true), sleep: () => (awake = false) };
}

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('compuerta', () => {
  it('con el servidor recién comprobado abre en el momento, sin otro pedido', async () => {
    const { monitor, gate, probe, wake } = setup();
    wake();
    monitor.check();
    await pass(0);
    gate.start();
    expect(gate.getState()).toBe('passed');
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it('con una respuesta vieja vuelve a comprobar', async () => {
    const { monitor, gate, wake, sleep } = setup();
    wake();
    monitor.check();
    await pass(FRESH_FOR_MS);
    sleep();
    gate.start();
    await pass(0);
    expect(gate.getState()).toBe('preparing');
  });

  it('si responde antes de los 20 s, abre sola', async () => {
    const { gate, wake } = setup();
    gate.start();
    await pass(10_000);
    expect(gate.getState()).toBe('preparing');
    wake();
    await pass(3_000);
    expect(gate.getState()).toBe('passed');
  });

  it('pasados los 20 s avisa, y al despertar espera al visitante', async () => {
    const { gate, wake } = setup();
    gate.start();
    await pass(WAKING_AFTER_MS);
    expect(gate.getState()).toBe('waking');
    wake();
    await pass(3_000);
    expect(gate.getState()).toBe('awake');
    gate.enter();
    expect(gate.getState()).toBe('passed');
  });

  it('a los 2 minutos se rinde, y reintentar empieza de nuevo', async () => {
    const { gate, wake } = setup();
    gate.start();
    await pass(UNRESPONSIVE_AFTER_MS);
    expect(gate.getState()).toBe('down');
    wake();
    gate.start();
    await pass(0);
    expect(gate.getState()).toBe('passed');
  });

  it('el clic da 2 minutos enteros aunque el precalentamiento ya llevara un rato', async () => {
    const { monitor, gate } = setup();
    monitor.check();
    await pass(UNRESPONSIVE_AFTER_MS - 1_000);
    gate.start();
    await pass(WAKING_AFTER_MS);
    expect(gate.getState()).toBe('waking');
  });

  it('sin red lo dice, y al volver sigue sola', async () => {
    const { monitor, gate, wake } = setup();
    gate.start();
    monitor.setOnline(false);
    expect(gate.getState()).toBe('offline');
    await pass(WAKING_AFTER_MS);
    expect(gate.getState()).toBe('offline');
    wake();
    monitor.setOnline(true);
    expect(gate.getState()).toBe('preparing');
    await pass(0);
    expect(gate.getState()).toBe('passed');
  });

  it('al salir de la página deja de escuchar', async () => {
    const { gate, wake } = setup();
    gate.start();
    gate.reset();
    wake();
    await pass(WAKING_AFTER_MS);
    expect(gate.getState()).toBe('idle');
  });
});

describe('monitor', () => {
  it('con la página oculta no hace más pedidos', async () => {
    const { monitor, probe } = setup();
    monitor.check();
    await pass(3_000);
    monitor.stop();
    await pass(30_000);
    expect(probe).toHaveBeenCalledTimes(2);
    expect(monitor.getState()).toBe('unknown');
  });

  it('una respuesta que llega después de cortar no cuenta', async () => {
    let respond = () => {};
    const monitor = createServerMonitor(() => new Promise<void>((done) => (respond = done)));
    monitor.check();
    monitor.stop();
    respond();
    await pass(0);
    expect(monitor.getState()).toBe('unknown');
  });
});
