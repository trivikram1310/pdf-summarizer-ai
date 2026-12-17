export interface Chat { id: number; title: string }
export interface Msg { id: number; role: string; text: string }

export async function api<T>(path: string, method = "GET", body?: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const token = sessionStorage.getItem("token");
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body && !form ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form ? body : body && JSON.stringify(body),
  });
  if (res.status === 401 && token) signOut();
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.detail ?? `Request failed (${res.status})`);
  return res.json();
}

export function signOut() {
  sessionStorage.clear();
  location.reload();
}
