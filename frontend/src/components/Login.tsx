import { useState } from "react";
import { api } from "../services/api";

export default function Login() {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function send(path: "/login" | "/register") {
    try {
      const r = await api<{ token: string; name: string }>(path, "POST", { name, password });
      sessionStorage.setItem("token", r.token);
      sessionStorage.setItem("name", r.name);
      location.reload();
    } catch (e) {
      const m = (e as Error).message;
      setError(typeof m === "string" && !m.includes("[object") ? m : "Username: 3+ letters or numbers. Password: 8+ characters.");
    }
  }

  return (
    <form className="login" onSubmit={(e) => { e.preventDefault(); send("/login"); }}>
      <h2>VoxMind</h2>
      <input className="command" value={name} onChange={(e) => setName(e.target.value)} placeholder="Username" aria-label="Username" autoComplete="username" />
      <input className="command" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" aria-label="Password" />
      <button type="submit">Log in</button> <button type="button" onClick={() => send("/register")}>Create account</button>
      <p role="alert">{error}</p>
    </form>
  );
}
