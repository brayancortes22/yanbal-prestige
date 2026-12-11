export type LoadingKind = 'read' | 'mutation' | 'route';

export interface LoadingSnapshot {
  readCount: number;
  mutationCount: number;
  routeActive: boolean;
  label: string;
}

interface ActiveTask {
  id: number;
  kind: LoadingKind;
  label: string;
  timerId: number;
}

type Listener = (snapshot: LoadingSnapshot) => void;

let nextId = 1;
const activeTasks = new Map<number, ActiveTask>();
let routeTimer: number | null = null;
let routeActive = false;
const listeners = new Set<Listener>();

const buildSnapshot = (): LoadingSnapshot => {
  let readCount = 0;
  let mutationCount = 0;
  let latestLabel = '';

  activeTasks.forEach((task) => {
    if (task.kind === 'mutation') {
      mutationCount++;
      if (task.label) latestLabel = task.label;
    } else if (task.kind === 'read') {
      readCount++;
      if (!latestLabel && task.label) latestLabel = task.label;
    }
  });

  return {
    readCount,
    mutationCount,
    routeActive,
    label: latestLabel || (mutationCount > 0 ? 'Procesando solicitud...' : 'Cargando...'),
  };
};

const emit = () => {
  const snap = buildSnapshot();
  listeners.forEach((fn) => fn(snap));
};

export const subscribeLoading = (listener: Listener): (() => void) => {
  listeners.add(listener);
  listener(buildSnapshot());
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Registra una operación en curso y aplica un tope de seguridad (12 s) para
 * evitar spinners bloqueados si la red se interrumpe inesperadamente.
 */
export const beginLoading = (kind: LoadingKind, label = ''): number => {
  if (typeof window === 'undefined') return 0;
  const id = nextId++;
  const timerId = window.setTimeout(() => endLoading(id), 12000);
  activeTasks.set(id, { id, kind, label, timerId });
  emit();
  return id;
};

export const endLoading = (id: number): void => {
  if (!id || typeof window === 'undefined') return;
  const task = activeTasks.get(id);
  if (!task) return;
  window.clearTimeout(task.timerId);
  activeTasks.delete(id);
  emit();
};

export const pulseRouteTransition = (durationMs = 360): void => {
  if (typeof window === 'undefined') return;
  if (routeTimer !== null) window.clearTimeout(routeTimer);
  routeActive = true;
  emit();
  routeTimer = window.setTimeout(() => {
    routeActive = false;
    routeTimer = null;
    emit();
  }, durationMs);
};
