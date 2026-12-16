import { useEffect, useRef, useState } from "react";

export function useSpeech(onHeard: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const rec = useRef<any>(null);
  const wanted = useRef(false);
  const heard = useRef(onHeard);
  heard.current = onHeard;

  const speak = (text: string) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*#`_]/g, ""));
    u.lang = "en-US";
    speechSynthesis.speak(u);
  };

  const stop = () => { wanted.current = false; rec.current?.stop(); setListening(false); };

  const start = () => {
    const R = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!R) return setError("Speech recognition needs Chrome or Edge.");
    const r = new R();
    r.lang = "en-US";
    r.continuous = true;
    r.onresult = (e: any) => {
      const text: string = e.results[e.results.length - 1][0].transcript.trim();
      // While speaking, accept only "stop" so the app does not hear itself.
      if (speechSynthesis.speaking && !/^stop( speaking| talking)?\.?$/i.test(text)) return;
      heard.current(text);
    };
    r.onerror = (e: any) => {
      if (e.error === "no-speech") return;
      wanted.current = false;
      setError(`Microphone error: ${e.error}`);
    };
    r.onend = () => (wanted.current ? r.start() : setListening(false));
    rec.current = r;
    wanted.current = true;
    setError("");
    r.start();
    setListening(true);
  };

  useEffect(() => () => { wanted.current = false; rec.current?.stop(); speechSynthesis.cancel(); }, []);
  return { listening, error, start, stop, speak };
}
