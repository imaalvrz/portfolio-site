import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createDespachoDemo,
  END_CHECK_MS,
  ENDS_BEFORE_MS,
  GATHER_MS,
  MAX_RECOVERIES,
  READY_TIMEOUT_MS,
  type FrameMessageEvent,
  type FrameWindow,
} from './despacho-demo';
import type { EntryResult } from './entry';
import { entryResponse } from './fixtures';

const APP = 'https://despacho.test';
const READY = { type: 'despacho:ready' };
const LOST = { type: 'despacho:session-lost' };
const TWO_HOURS = 120 * 60_000;
const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);

function setup() {
  let round = 0;
  const calls: ((result: EntryResult) => void)[] = [];
  let hold = false;
  const ready = (restarted = false): EntryResult => ({
    status: 'ready',
    response: entryResponse(++round),
    endsAt: Date.now() + TWO_HOURS,
    restarted,
  });
  const enter = vi.fn(() =>
    hold
      ? new Promise<EntryResult>((resolve) => calls.push(resolve))
      : Promise.resolve<EntryResult>(ready()),
  );
  let handler: ((event: FrameMessageEvent) => void) | undefined;
  const listen = vi.fn((next: (event: FrameMessageEvent) => void) => {
    handler = next;
    return () => (handler = undefined);
  });
  const demo = createDespachoDemo({ enter, listen, appOrigin: APP });
  const frame = () => ({ postMessage: vi.fn<FrameWindow['postMessage']>() });
  const windows = [frame(), frame()] as const;
  const say = (index: 0 | 1, data: unknown = READY, origin = APP) =>
    handler?.({ data, origin, source: windows[index] });
  // Los nombres que recibió un marco en el último mensaje, y de qué entrada son.
  const received = (index: 0 | 1) => {
    const [message] = windows[index].postMessage.mock.lastCall ?? [];
    return message?.sessions.map(({ user, tokens }) => `${user.name} ${tokens.accessToken[7]}`);
  };
  return {
    demo,
    enter,
    listen,
    windows,
    say,
    received,
    ready,
    isListening: () => handler !== undefined,
    status: () => demo.getState().status,
    holdEntries: () => (hold = true),
    answer: (result: EntryResult) => calls.shift()!(result),
    raw: (event: FrameMessageEvent) => handler?.(event),
    async open(mode: 'two' | 'one' = 'two') {
      demo.start(mode);
      await pass(0);
      demo.attach(0, windows[0]);
      if (mode === 'two') demo.attach(1, windows[1]);
      say(0);
      if (mode === 'two') say(1);
    },
  };
}

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-29T12:00:00Z') }));
afterEach(() => void vi.useRealTimers());

describe('abrir', () => {
  it('pide las sesiones antes de crear los marcos, y ya escucha cuando los crea', async () => {
    const t = setup();
    t.holdEntries();
    let listeningOnOpen: boolean | undefined;
    t.demo.subscribe(() => {
      if (t.status() === 'open') listeningOnOpen = t.isListening();
    });
    t.demo.start('two');
    expect(t.status()).toBe('entering');
    t.answer(t.ready());
    await pass(0);
    expect(t.status()).toBe('open');
    expect(listeningOnOpen).toBe(true);
  });

  it('manda a cada marco solo su sesión, al origen exacto', async () => {
    const t = setup();
    await t.open();
    expect(t.received(0)).toEqual(['Marta Quiroga 1']);
    expect(t.received(1)).toEqual(['Lucas Ferreyra 1']);
    for (const { postMessage } of t.windows) {
      expect(postMessage).toHaveBeenCalledTimes(1);
      expect(postMessage.mock.lastCall![0]).toMatchObject({
        type: 'despacho:sessions',
        expiresAt: entryResponse().expiresAt,
      });
      expect(postMessage.mock.lastCall![1]).toBe(APP);
    }
  });

  it('en un solo marco van la dueña y Lucas, sin Sofía', async () => {
    const t = setup();
    await t.open('one');
    expect(t.received(0)).toEqual(['Marta Quiroga 1', 'Lucas Ferreyra 1']);
  });

  it('no manda nada antes del aviso del marco', async () => {
    const t = setup();
    t.demo.start('two');
    await pass(0);
    t.demo.attach(0, t.windows[0]);
    expect(t.windows[0].postMessage).not.toHaveBeenCalled();
  });

  it('una falla de la entrada no crea marcos, y se puede reintentar', async () => {
    const t = setup();
    const failure = { kind: 'full', retryAfterSeconds: 600 } as const;
    t.enter.mockResolvedValueOnce({ status: 'failed', failure });
    t.demo.start('two');
    await pass(0);
    expect(t.demo.getState()).toEqual({ status: 'failed', failure });
    expect(t.isListening()).toBe(false);
    t.demo.start('two');
    await pass(0);
    expect(t.status()).toBe('open');
  });

  it('una respuesta sin dueña o sin técnico no abre', async () => {
    const t = setup();
    const response = entryResponse();
    response.sessions = response.sessions.slice(0, 1);
    t.enter.mockResolvedValueOnce({
      status: 'ready',
      response,
      endsAt: Date.now() + TWO_HOURS,
      restarted: false,
    });
    t.demo.start('two');
    await pass(0);
    expect(t.demo.getState()).toEqual({ status: 'failed', failure: { kind: 'unavailable' } });
  });

  it('si un marco no avisa en 20 s, se cierran los dos', async () => {
    const t = setup();
    t.demo.start('two');
    await pass(0);
    t.demo.attach(0, t.windows[0]);
    t.demo.attach(1, t.windows[1]);
    t.say(0);
    await pass(READY_TIMEOUT_MS - 1);
    expect(t.status()).toBe('open');
    await pass(1);
    expect(t.status()).toBe('unopened');
    expect(t.isListening()).toBe(false);
  });

  it('reabrir da otros 20 s: el plazo de la demo anterior no cuenta', async () => {
    const t = setup();
    t.demo.start('two');
    await pass(READY_TIMEOUT_MS - 1_000);
    t.demo.reset();
    t.demo.start('two');
    await pass(READY_TIMEOUT_MS - 1_000);
    expect(t.status()).toBe('open');
  });

  it('volver a enganchar un marco no reenvía sus sesiones', async () => {
    const t = setup();
    await t.open();
    t.demo.attach(0, null);
    t.demo.attach(0, t.windows[0]);
    expect(t.windows[0].postMessage).toHaveBeenCalledTimes(1);
  });

  it('en la primera entrada no avisa que volvió a empezar', async () => {
    const t = setup();
    t.enter.mockResolvedValueOnce(t.ready(true));
    t.demo.start('two');
    await pass(0);
    expect(t.demo.getState()).toEqual({ status: 'open', mode: 'two', restarted: false });
  });

  it('un doble clic no pide dos entradas', async () => {
    const t = setup();
    t.demo.start('two');
    t.demo.start('two');
    await pass(0);
    expect(t.enter).toHaveBeenCalledTimes(1);
  });
});

describe('mensajes ajenos', () => {
  it.each([
    ['otro origen', (t: ReturnType<typeof setup>) => t.say(0, LOST, 'https://otro.test')],
    ['origen null', (t: ReturnType<typeof setup>) => t.say(0, LOST, 'null')],
    [
      'otra ventana',
      (t: ReturnType<typeof setup>) => t.raw({ data: LOST, origin: APP, source: {} }),
    ],
    [
      'sin ventana',
      (t: ReturnType<typeof setup>) => t.raw({ data: LOST, origin: APP, source: null }),
    ],
    ['otro tipo', (t: ReturnType<typeof setup>) => t.say(0, { type: 'despacho:sessions' })],
    ['un string', (t: ReturnType<typeof setup>) => t.say(0, 'despacho:session-lost')],
    ['null', (t: ReturnType<typeof setup>) => t.say(0, null)],
  ])('%s: se ignora', async (_name, send) => {
    const t = setup();
    await t.open();
    send(t);
    await pass(GATHER_MS);
    expect(t.status()).toBe('open');
    expect(t.enter).toHaveBeenCalledTimes(1);
  });

  it('sin marco enganchado, un mensaje sin ventana no recibe sesiones ni rompe', async () => {
    const t = setup();
    t.demo.start('two');
    await pass(0);
    t.raw({ data: READY, origin: APP, source: null });
    t.raw({ data: READY, origin: APP, source: undefined });
    // Si el mensaje sin ventana contara, este sería un segundo `ready` y pediría otra entrada.
    t.demo.attach(0, t.windows[0]);
    t.say(0);
    expect(t.status()).toBe('open');
    expect(t.received(0)).toEqual(['Marta Quiroga 1']);
  });
});

describe('recuperar', () => {
  it('una sesión perdida pide una entrada nueva para los dos marcos', async () => {
    const t = setup();
    await t.open();
    t.say(1, LOST);
    expect(t.status()).toBe('recovering');
    await pass(GATHER_MS);
    expect(t.demo.getState()).toEqual({ status: 'open', mode: 'two', restarted: false });
    expect(t.received(0)).toEqual(['Marta Quiroga 2']);
    expect(t.received(1)).toEqual(['Lucas Ferreyra 2']);
  });

  it('un segundo ready es un marco recargado: no se reenvían las sesiones anteriores', async () => {
    const t = setup();
    await t.open();
    t.say(0);
    expect(t.windows[0].postMessage).toHaveBeenCalledTimes(1);
    await pass(GATHER_MS);
    expect(t.received(0)).toEqual(['Marta Quiroga 2']);
    expect(t.received(1)).toEqual(['Lucas Ferreyra 2']);
  });

  it('junta los avisos de los dos marcos en una sola entrada', async () => {
    const t = setup();
    await t.open();
    t.say(0, LOST);
    await pass(GATHER_MS - 1);
    t.say(1, LOST);
    await pass(GATHER_MS);
    expect(t.enter).toHaveBeenCalledTimes(2);
  });

  it('con una entrada en vuelo, otro aviso no pide otra', async () => {
    const t = setup();
    await t.open();
    t.holdEntries();
    t.say(0, LOST);
    await pass(GATHER_MS);
    t.say(1, LOST);
    t.say(1);
    await pass(GATHER_MS);
    expect(t.enter).toHaveBeenCalledTimes(2);
    t.answer(t.ready());
    await pass(0);
    expect(t.status()).toBe('open');
    expect(t.received(1)).toEqual(['Lucas Ferreyra 2']);
  });

  it('si un marco todavía no avisó, recibe las sesiones nuevas y no las viejas', async () => {
    const t = setup();
    t.demo.start('two');
    await pass(0);
    t.demo.attach(0, t.windows[0]);
    t.demo.attach(1, t.windows[1]);
    t.say(0);
    t.say(0, LOST);
    t.holdEntries();
    await pass(GATHER_MS);
    t.say(1);
    expect(t.windows[1].postMessage).not.toHaveBeenCalled();
    t.answer(t.ready());
    await pass(0);
    expect(t.windows[1].postMessage).toHaveBeenCalledTimes(1);
    expect(t.received(1)).toEqual(['Lucas Ferreyra 2']);
  });

  it('avisa si el sandbox es otro', async () => {
    const t = setup();
    await t.open();
    t.enter.mockResolvedValueOnce(t.ready(true));
    t.say(0, LOST);
    await pass(GATHER_MS);
    expect(t.demo.getState()).toEqual({ status: 'open', mode: 'two', restarted: true });
  });

  it('una falla al recuperar cierra los marcos', async () => {
    const t = setup();
    await t.open();
    t.enter.mockResolvedValueOnce({ status: 'failed', failure: { kind: 'busy' } });
    t.say(0, LOST);
    await pass(GATHER_MS);
    expect(t.demo.getState()).toEqual({ status: 'failed', failure: { kind: 'busy' } });
  });

  it('a la cuarta se cierra, y empezar de nuevo vuelve a contar desde cero', async () => {
    const t = setup();
    await t.open();
    for (let i = 0; i < MAX_RECOVERIES; i++) {
      t.say(0, LOST);
      await pass(GATHER_MS);
      expect(t.status()).toBe('open');
    }
    t.say(0, LOST);
    await pass(GATHER_MS);
    expect(t.demo.getState()).toEqual({ status: 'ended', reason: 'interrupted' });
    expect(t.enter).toHaveBeenCalledTimes(1 + MAX_RECOVERIES);
    await t.open();
    t.say(0, LOST);
    await pass(GATHER_MS);
    expect(t.status()).toBe('open');
  });
});

describe('terminar', () => {
  it('cierra antes que el sandbox', async () => {
    const t = setup();
    await t.open();
    await pass(TWO_HOURS - ENDS_BEFORE_MS - 1);
    expect(t.status()).toBe('open');
    await pass(1);
    expect(t.demo.getState()).toEqual({ status: 'ended', reason: 'expired' });
    expect(t.isListening()).toBe(false);
  });

  it('un reloj que se atrasó no deja la demo abierta para siempre', async () => {
    const t = setup();
    await t.open();
    vi.setSystemTime(Date.now() - 60_000);
    await pass(TWO_HOURS + 60_000);
    expect(t.status()).toBe('ended');
  });

  it('una computadora que durmió lo nota sola, aunque nadie avise', async () => {
    const t = setup();
    await t.open();
    vi.setSystemTime(Date.now() + TWO_HOURS);
    await pass(END_CHECK_MS);
    expect(t.status()).toBe('ended');
  });

  it('un sandbox nuevo corre el final', async () => {
    const t = setup();
    await t.open();
    await pass(TWO_HOURS / 2);
    t.say(0, LOST);
    await pass(GATHER_MS);
    await pass(TWO_HOURS / 2);
    expect(t.status()).toBe('open');
  });

  it('el final de una demo no corta la entrada siguiente', async () => {
    const t = setup();
    await t.open();
    await pass(TWO_HOURS);
    t.holdEntries();
    t.demo.start('two');
    t.demo.checkEnd();
    expect(t.status()).toBe('entering');
  });

  it('una computadora que durmió lo nota al volver', async () => {
    const t = setup();
    await t.open();
    vi.setSystemTime(Date.now() + TWO_HOURS);
    t.demo.checkEnd();
    expect(t.status()).toBe('ended');
  });

  it('salir de la página descarta la entrada en vuelo', async () => {
    const t = setup();
    t.holdEntries();
    t.demo.start('two');
    t.demo.reset();
    t.answer(t.ready());
    await pass(0);
    expect(t.status()).toBe('idle');
    expect(t.isListening()).toBe(false);
  });

  it('una entrada descartada no pisa a la que vino después', async () => {
    const t = setup();
    t.holdEntries();
    t.demo.start('two');
    t.demo.reset();
    t.demo.start('two');
    t.answer({ status: 'failed', failure: { kind: 'busy' } });
    await pass(0);
    expect(t.status()).toBe('entering');
    t.answer(t.ready());
    await pass(0);
    expect(t.status()).toBe('open');
  });

  it('salir mientras se juntan avisos no pide una entrada', async () => {
    const t = setup();
    await t.open();
    t.say(0, LOST);
    t.demo.reset();
    await pass(TWO_HOURS);
    expect(t.enter).toHaveBeenCalledTimes(1);
    expect(t.status()).toBe('idle');
  });
});
