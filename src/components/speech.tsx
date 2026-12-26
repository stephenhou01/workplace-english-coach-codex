import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { Square, Volume2 } from "lucide-react";
import type { Mode } from "@/lib/types";

export function useSpeech(
  mode: Mode | undefined,
  rate: number,
  voice: string,
  pitch: number,
) {
  const [active, setActive] = useState("");
  const [error, setError] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const task = useRef<AbortController | null>(null);
  const stop = useCallback(() => {
    task.current?.abort();
    player.current?.pause();
    window.speechSynthesis?.cancel();
    setActive("");
    setError(false);
  }, []);
  useEffect(() => stop, [stop]);

  async function play(text: string) {
    stop();
    if (text === active) return;
    const controller = new AbortController();
    task.current = controller;
    const { signal } = controller;
    setActive(text);
    const done = () => {
      if (!signal.aborted) setActive("");
    };
    const fail = () => {
      if (!signal.aborted) {
        done();
        setError(true);
      }
    };
    function browser() {
      if (signal.aborted) return;
      const synth = window.speechSynthesis;
      if (!synth) return fail();
      const line = new SpeechSynthesisUtterance(text);
      line.lang = "en-US";
      line.voice =
        synth.getVoices().find((v) => /^en[-_](US|GB)/i.test(v.lang)) ?? null;
      line.rate = rate;
      line.pitch = pitch;
      line.onend = done;
      line.onerror = fail;
      synth.speak(line);
    }
    if (mode === "demo") return browser();
    try {
      const result = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice }),
        signal,
      });
      const { audioUrl, audioBase64, mimeType } = await result.json();
      if (signal.aborted) return;
      if (!audioUrl && !audioBase64) return browser();
      const audio = new Audio(
        audioUrl ?? "data:" + mimeType + ";base64," + audioBase64,
      );
      player.current = audio;
      audio.playbackRate = rate;
      audio.onended = done;
      await audio.play();
      audio.onerror = browser;
    } catch {
      browser();
    }
  }
  return { play, stop, active, error };
}
export const SpeechContext = createContext<ReturnType<typeof useSpeech> | null>(
  null,
);
export function Speak({
  text,
  label = false,
}: {
  text: string;
  label?: boolean;
}) {
  const speech = useContext(SpeechContext)!;
  const playing = speech.active === text;
  const title = playing ? "停止朗读" : "朗读";
  return (
    <button
      className="speak"
      aria-label={title + " " + text}
      onClick={() => speech.play(text)}
    >
      {playing ? (
        <Square size={16} fill="currentColor" />
      ) : (
        <Volume2 size={18} />
      )}
      {label && title}
    </button>
  );
}
