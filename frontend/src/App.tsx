import { useEffect, useRef, useState } from "react";
import { api, signOut, type Chat, type Msg } from "./services/api";
import Bust from "./components/Bust";
import { useSpeech } from "./hooks/useSpeech";

export default function App() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [cid, setCid] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [status, setStatus] = useState("Press Start listening.");
  const [wake, setWake] = useState(false);
  const [typed, setTyped] = useState("");
  const confirm = useRef<null | (() => Promise<void>)>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = useRef(false);

  const say = (t: string) => { setStatus(t); voice.speak(t); };
  const refresh = async () => setChats(await api<Chat[]>("/conversations"));
  const open = async (id: number) => { setCid(id); setMsgs(await api<Msg[]>(`/conversations/${id}/messages`)); };
  const create = async () => { const c = await api<Chat>("/conversations", "POST"); await refresh(); await open(c.id); return c.id; };
  const fail = (e: unknown) => say((e as Error).message);

  async function run(heard: string, fromKeyboard = false) {
    let text = heard;
    if (wake && !fromKeyboard && !/^stop/i.test(text)) {
      const m = text.match(/^(?:hey )?(?:vox ?mind|vox)[, ]+(.+)/i);
      if (!m) return;
      text = m[1];
    }
    if (confirm.current) {
      const action = confirm.current;
      confirm.current = null;
      if (/^(yes|confirm)\b/i.test(text)) await action().catch(fail);
      else say("Cancelled.");
      return;
    }
    const { action, arg } = await api<{ action: string; arg: string }>("/command", "POST", { text });
    if (action === "stop") return speechSynthesis.cancel();
    if (busy.current) return say("Still working.");
    const ask = (q: string, c: () => Promise<void>) => { confirm.current = c; say(`${q} Say yes to confirm.`); };
    if (action === "new") { await create(); say("New chat ready."); }
    else if (action === "open") {
      const c = chats.find((x, i) => x.title.toLowerCase() === arg.toLowerCase() || String(i + 1) === arg || `chat ${x.id}` === arg);
      if (c) { await open(c.id); say(`Opened ${c.title}.`); } else say("I could not find that chat.");
    }
    else if (action === "list") say(chats.map((c, i) => `${i + 1}, ${c.title}`).join(". ") || "No chats yet.");
    else if (action === "logout") { await api("/logout", "POST"); signOut(); }
    else if (action === "pdfs") {
      const list = await api<{ filename: string; chat: string }[]>("/pdfs");
      say(list.map((d) => `${d.filename} in ${d.chat}`).join(". ") || "No PDFs yet.");
    }
    else if (action === "repeat") say([...msgs].reverse().find((m) => m.role === "model")?.text ?? "Nothing to repeat.");
    else if (action === "provider") say("The AI provider is Google Gemini.");
    else if (action === "exit") { voice.stop(); say("Session ended. You can close this tab."); }
    else if (action === "open_pdf") { picker.current?.focus(); say("Please click Choose PDF. The browser does not let voice open the file window."); }
    else if (["rename", "delete", "clear"].includes(action)) {
      if (cid === null) return say("Open a chat first.");
      if (action === "rename") { await api(`/conversations/${cid}`, "PATCH", { text: arg }); await refresh(); say("Renamed."); }
      else if (action === "delete") ask("Delete this chat and its PDFs?", async () => { await api(`/conversations/${cid}`, "DELETE"); setCid(null); setMsgs([]); await refresh(); say("Deleted."); });
      else ask("Clear this chat history?", async () => { await api(`/conversations/${cid}/messages`, "DELETE"); setMsgs([]); say("Cleared."); });
    } else {
      busy.current = true;
      try {
        const id = cid ?? (await create());
        setStatus("Thinking…");
        const { answer } = await api<{ answer: string }>(`/conversations/${id}/chat`, "POST", { text: arg });
        await open(id);
        say(answer);
      } finally { busy.current = false; }
    }
  }

  const voice = useSpeech((t) => run(t).catch(fail));
  useEffect(() => { refresh().catch(fail); }, []);

  async function upload(file?: File) {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    setStatus("Reading PDF…");
    const id = cid ?? (await create());
    await api(`/conversations/${id}/pdf`, "POST", form);
    say("PDF ready. Ask me about it.");
  }

  return (
    <>
    <Bust />
    <main className="ui">
      <header className="brand"><div><div className="name">VoxMind</div><div className="sub">Voice assistant</div></div></header>
      <div className="counter" title="Conversations">{String(chats.length).padStart(2, "0")}</div>
      <div className="tags">
        <button className={voice.listening ? "active" : ""} onClick={voice.listening ? voice.stop : voice.start}>{voice.listening ? "Listening" : "Start listening"}</button>
        <button className={wake ? "active" : ""} aria-pressed={wake} onClick={() => setWake(!wake)}>Wake word “Vox”</button>
        <label>Choose PDF
          <input ref={picker} type="file" accept="application/pdf" onChange={(e) => { upload(e.target.files?.[0]).catch(fail); e.target.value = ""; }} />
        </label>
      </div>
      <nav className="list">
        {chats.map((c, i) => <button key={c.id} className={c.id === cid ? "active" : ""} onClick={() => open(c.id).catch(fail)}>{i + 1}. {c.title}</button>)}
      </nav>
      <section className="about">
        <button onClick={() => run("log out", true).catch(fail)}>Log out ({sessionStorage.getItem("name")})</button>
        <form onSubmit={(e) => { e.preventDefault(); const t = typed.trim(); if (!t) return; setTyped(""); run(t, true).catch(fail); }}>
          <input className="command" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type a command or question" aria-label="Command" />
        </form>
        <h2>[status]</h2><p role="status">{voice.error || status}</p>
        <h2>[conversation]</h2>
        {msgs.map((m) => <p key={m.id}>{m.role === "user" ? "You: " : "Vox: "}{m.text}</p>)}
      </section>
    </main>
    </>
  );
}