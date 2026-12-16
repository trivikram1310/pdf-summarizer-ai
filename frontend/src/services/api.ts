export interface Chat { id: number; title: string }
export interface Msg { id: number; role: string; text: string }

export interface Log { time: string; line: string }
let logs: Log[] = [];
const listeners = new Set<(l: Log[]) => void>();
export function watchLogs(fn: (l: Log[]) => void) {
  listeners.add(fn);
  fn(logs);
  return () => { listeners.delete(fn); };
}
function log(line: string) {
  logs = [{ time: new Date().toLocaleTimeString(), line }, ...logs].slice(0, 50);
  listeners.forEach((fn) => fn(logs));
}

export async function api<T>(path: string, method = "GET", body?: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const started = performance.now();
  const res = await fetch(`/api${path}`, {
    method,
    headers: body && !form ? { "Content-Type": "application/json" } : undefined,
    body: form ? body : body && JSON.stringify(body),
  });
  if (!res.ok) log(`${method} ${path} → ${res.status} failed`);
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.detail ?? `Request failed (${res.status})`);
  const data = await res.json();
  log(`${method} ${path} → ${res.status} (${Math.round(performance.now() - started)} ms)`);
  if (path === "/command") log(`heard “${(body as { text: string }).text}” → ${data.action} ${data.arg}`);
  return data;
}