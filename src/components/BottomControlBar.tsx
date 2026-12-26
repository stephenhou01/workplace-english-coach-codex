import { useState, useRef, useEffect, useContext } from "react";
import { Mic, Square, Keyboard, Send, Lightbulb } from "lucide-react";
import type { Character, InputSource, Mode } from "@/lib/types";
import { SpeechContext } from "./speech";
import { record } from "./record";

export default function BottomControlBar({
  character,
  target,
  practice,
  focus,
  busy,
  mode,
  hasTurns,
  send: onSend,
}: {
  hasTurns: boolean;
  character: Character;
  target: string;
  practice: (s: string) => void;
  focus: boolean;
  busy: boolean;
  mode?: Mode;
  send: (text: string, source: InputSource) => void;
}) {
  const [expanded, expand] = useState(!hasTurns);
  const [typing, type] = useState(false);
  const [draft, edit] = useState("");
  const [error, warn] = useState("");
  const [phase, setPhase] = useState<
    "idle" | "starting" | "recording" | "processing"
  >("idle");
  const [seconds, tick] = useState(0);
  const [preview, show] = useState("");
  const speech = useContext(SpeechContext)!;
  const session = useRef<ReturnType<typeof record> | null>(null);
  const [ideas, suggest] = useState(false);
  const recording = phase === "recording";
  const locked = busy || phase !== "idle";
  useEffect(() => () => session.current?.close(), []);
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  function send(text: string, source: InputSource = "text") {
    expand(false);
    suggest(false);
    onSend(text, source);
  }

  function microphone() {
    if (recording) return session.current?.stop();
    speech.stop();
    warn("");
    show("");
    tick(0);
    setPhase("starting");
    session.current = record(
      mode,
      show,
      () => setPhase("recording"),
      () => setPhase("processing"),
      (text, message) => {
        setPhase("idle");
        show("");
        if (text && text.length <= 1500) send(text, "voice");
        else
          warn(
            message ??
              (text
                ? "录音过长，请分段练习。"
                : "没有听清，请重试或使用文字输入。"),
          );
      },
    );
  }

  return (
    <footer>
      {target ? (
        <section className="target">
          <p>{target}</p>
          <button onClick={() => speech.play(target)}>听一遍</button>
          <button onClick={() => practice("")}>取消</button>
        </section>
      ) : (
        phase === "idle" &&
        expanded && (
          <>
            {ideas && !focus && <small>攻略 · {character.tip}</small>}
            <div className="chips">
              {[
                ...character.samples,
                ...(ideas ? character.winkExamples : []),
              ].map((text) => (
                <button
                  key={text}
                  disabled={locked}
                  onClick={() => {
                    warn("");
                    send(text, "sample");
                  }}
                >
                  {text}
                </button>
              ))}
            </div>
          </>
        )
      )}
      {(error || speech.error) && (
        <p role="status">{error || "朗读不可用，请检查设备的英文语音设置。"}</p>
      )}
      {preview && <p className="preview">{preview}</p>}
      {typing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim() && !busy) {
              send(draft.trim());
              edit("");
            }
          }}
        >
          <button
            type="button"
            aria-label="切换语音输入"
            onClick={() => type(false)}
          >
            <Mic />
          </button>
          <input
            autoFocus
            placeholder="输入一句英语…"
            aria-label="文字输入"
            maxLength={1500}
            value={draft}
            onChange={(e) => edit(e.target.value)}
          />
          <button aria-label="发送" disabled={busy || !draft.trim()}>
            <Send size={20} />
          </button>
        </form>
      ) : (
        <div className="controls">
          <button
            aria-label="文字输入"
            disabled={locked}
            onClick={() => {
              type(true);
              warn("");
              speech.stop();
            }}
          >
            <Keyboard />
          </button>
          <button
            className={recording ? "record live" : "record"}
            onClick={microphone}
            disabled={locked && !recording}
          >
            <span className={recording ? "mic live" : "mic"}>
              {recording ? <Square fill="white" /> : <Mic size={21} />}
            </span>
            {recording ? (
              <>
                <span className="wave">
                  {Array.from({ length: 9 }, (_, i) => (
                    <i key={i} style={{ animationDelay: -i * 0.17 + "s" }} />
                  ))}
                </span>
                {new Date(seconds * 1000).toISOString().slice(14, 19)} · 结束
              </>
            ) : phase === "starting" ? (
              "正在打开麦克风…"
            ) : phase === "processing" ? (
              "正在识别…"
            ) : busy ? (
              "等待教练回复…"
            ) : (
              "点击说英语"
            )}
          </button>
          {phase === "starting" && (
            <button
              className="keyboard"
              onClick={() => {
                session.current?.close();
                setPhase("idle");
              }}
            >
              取消
            </button>
          )}
          {phase !== "starting" && (
            <button
              disabled={locked || !!target}
              aria-label="灵感"
              aria-expanded={ideas}
              onClick={() => {
                expand(!ideas);
                suggest(!ideas);
              }}
            >
              <Lightbulb />
            </button>
          )}{" "}
        </div>
      )}
    </footer>
  );
}
