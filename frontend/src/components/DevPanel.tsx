import { useEffect, useState } from "react";
import { watchLogs, type Log } from "../services/api";

export default function DevPanel() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [health, setHealth] = useState("checking");

  useEffect(() => watchLogs(setLogs), []);
  useEffect(() => {
    const check = () => fetch("/api/health")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((h) => setHealth(`online, ${h.provider}, key ${h.key_configured ? "set" : "missing"}`))
      .catch(() => setHealth("offline"));
    check();
    const id = setInterval(check, 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <aside className="dev" aria-label="Developer panel">
      <h2>[developer]</h2>
      <p>Backend: {health}</p>
      <h2>[log]</h2>
      {logs.length === 0 && <p>No requests yet.</p>}
      <ul>{logs.map((l, i) => <li key={logs.length - i}><span>{l.time}</span> {l.line}</li>)}</ul>
    </aside>
  );
}