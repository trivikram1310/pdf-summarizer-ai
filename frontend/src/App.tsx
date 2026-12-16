
import ParticleAvatar from "./components/ParticleAvatar";
import { useEffect, useRef, useState } from "react";
import { api, type Chat, type Msg } from "./services/api";
import { useSpeech } from "./hooks/useSpeech";

const WAKE = "Nova";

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

  const voice = useSpeech((text: string) => {
    run(text).catch(fail);
  });

  const say = (text: string) => {
    setStatus(text);
    voice.speak(text);
  };

  const refresh = async () => {
    setChats(await api<Chat[]>("/conversations"));
  };

  const open = async (id: number) => {
    setCid(id);
    setMsgs(await api<Msg[]>(`/conversations/${id}/messages`));
  };

  const create = async (): Promise<number> => {
    const chat = await api<Chat>("/conversations", "POST");
    await refresh();
    await open(chat.id);
    return chat.id;
  };

  const fail = (error: unknown) => {
    say(error instanceof Error ? error.message : "Something went wrong.");
  };

  async function run(heard: string, fromKeyboard = false) {
    let text = heard.trim();

    if (!text) return;

    if (wake && !fromKeyboard && !/^stop/i.test(text)) {
      const match = text.match(
        new RegExp(`^(?:hey )?${WAKE}[, ]+(.+)`, "i")
      );

      if (!match) return;

      text = match[1];
    }

    if (confirm.current) {
      const action = confirm.current;
      confirm.current = null;

      if (/^(yes|confirm)\b/i.test(text)) {
        await action().catch(fail);
      } else {
        say("Cancelled.");
      }

      return;
    }

    const { action, arg } = await api<{
      action: string;
      arg: string;
    }>("/command", "POST", { text });

    if (action === "stop") {
      window.speechSynthesis?.cancel();
      return;
    }

    if (busy.current) {
      return say("Still working.");
    }

    const ask = (
      question: string,
      callback: () => Promise<void>
    ) => {
      confirm.current = callback;
      say(`${question} Say yes to confirm.`);
    };

    if (action === "new") {
      await create();
      say("New chat ready.");
    }

    else if (action === "open") {
      const chat = chats.find(
        (item, index) =>
          item.title.toLowerCase() === arg.toLowerCase() ||
          String(index + 1) === arg ||
          `chat ${item.id}` === arg
      );

      if (chat) {
        await open(chat.id);
        say(`Opened ${chat.title}.`);
      } else {
        say("I could not find that chat.");
      }
    }

    else if (action === "list") {
      say(
        chats
          .map((chat, index) => `${index + 1}, ${chat.title}`)
          .join(". ") || "No chats yet."
      );
    }

    else if (action === "pdfs") {
      const list = await api<
        { filename: string; chat: string; uploaded: string }[]
      >("/pdfs");

     say(
  list.map((d) => `${d.filename}, in ${d.chat}`).join(". ") ||
  "No PDFs uploaded yet."
);
    }

    else if (action === "repeat") {
      say(
        [...msgs].reverse().find((message) => message.role === "model")
          ?.text ?? "Nothing to repeat."
      );
    }

    else if (action === "provider") {
      say("The AI provider is Google Gemini.");
    }

    else if (action === "exit") {
      voice.stop();
      say("Session ended. You can close this tab.");
    }

   else if (action === "open_pdf") {
  try {
    setStatus("Opening Windows file manager...");

    const result = await api<{ filename: string }>(
      "/select-pdf",
      "POST"
    );

    say(`${result.filename} selected. Processing PDF.`);

  } catch (error) {
    fail(error);
  }
}

    else if (["rename", "delete", "clear"].includes(action)) {
      if (cid === null) {
        return say("Open a chat first.");
      }

      if (action === "rename") {
        await api(`/conversations/${cid}`, "PATCH", {
          text: arg
        });

        await refresh();
        say("Renamed.");
      }

      else if (action === "delete") {
        ask(
          "Delete this chat and its PDFs?",
          async () => {
            await api(`/conversations/${cid}`, "DELETE");
            setCid(null);
            setMsgs([]);
            await refresh();
            say("Deleted.");
          }
        );
      }

      else if (action === "clear") {
        ask(
          "Clear this chat history?",
          async () => {
            await api(`/conversations/${cid}/messages`, "DELETE");
            setMsgs([]);
            say("Cleared.");
          }
        );
      }
    }

    else {
      busy.current = true;

      try {
        const id = cid ?? await create();

        setStatus("Thinking...");

        const { answer } = await api<{ answer: string }>(
          `/conversations/${id}/chat`,
          "POST",
          { text: arg }
        );

        await open(id);
        say(answer);
      } finally {
        busy.current = false;
      }
    }
  }

  useEffect(() => {
    refresh().catch(fail);
  }, []);

  async function upload(file?: File) {
    if (!file) return;

    try {
      const form = new FormData();
      form.append("file", file);

      setStatus("Reading PDF...");

      const id = cid ?? await create();

      await api(`/conversations/${id}/pdf`, "POST", form);

      say("PDF ready. Ask me about it.");
    } catch (error) {
      fail(error);
    }
  }

  return (
    <main className="ui">
      <ParticleAvatar />

      <header className="brand">
        <div>
          <div className="name">VoxMind</div>
          <div className="sub">Voice assistant</div>
        </div>
      </header>

      <div className="counter" title="Conversations">
        {String(chats.length).padStart(2, "0")}
      </div>

      <div className="tags">
        <button
          className={voice.listening ? "active" : ""}
          onClick={voice.listening ? voice.stop : voice.start}
        >
          {voice.listening ? "Listening" : "Start listening"}
        </button>

        <button
          className={wake ? "active" : ""}
          aria-pressed={wake}
          onClick={() => setWake(!wake)}
        >
          Wake word “{WAKE}”
        </button>

        <label>
          Choose PDF

          <input
            ref={picker}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              void upload(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>

      <nav className="list">
        {chats.map((chat, index) => (
          <button
            key={chat.id}
            className={chat.id === cid ? "active" : ""}
            onClick={() => open(chat.id).catch(fail)}
          >
            {index + 1}. {chat.title}
          </button>
        ))}
      </nav>

      <section className="about">
        <form
          onSubmit={(event) => {
            event.preventDefault();

            const text = typed.trim();
            if (!text) return;

            setTyped("");
            run(text, true).catch(fail);
          }}
        >
          <input
            className="command"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Type a command or question, then press Enter"
            aria-label="Command"
          />
        </form>

        <h2>[status]</h2>

        <p role="status">
          {voice.error || status}
        </p>

        <h2>[conversation]</h2>

        {msgs.map((message) => (
          <p key={message.id}>
            {message.role === "user" ? "You: " : "Vox: "}
            {message.text}
          </p>
        ))}
      </section>
    </main>
  );
}
