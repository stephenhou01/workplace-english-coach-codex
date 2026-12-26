import { useState, useRef, useEffect, useContext } from "react";
import {
  ChevronDown,
  Mic,
  Square,
  Keyboard,
  Send,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import type { Mode } from "@/lib/types";
import { SpeechContext } from "./speech";
import { record } from "./record";

export default function BottomControlBar({
  samples,
  busy,
  mode,
  hasTurns,
  send: onSend,
}: {
  hasTurns: boolean;
  samples: string[];
  busy: boolean;
  mode?: Mode;
  send: (text: string) => void;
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
  const strip = useRef<HTMLDivElement>(null);
  const recording = phase === "recording";
  const locked = busy || phase !== "idle";
  useEffect(() => () => session.current?.close(), []);
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  function send(text: string) {
    expand(false);
    onSend(text);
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
        if (text && text.length <= 1500) send(text);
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
      {phase === "idle" && (
        <div className="samples">
          <button aria-expanded={expanded} onClick={() => expand(!expanded)}>
            <Lightbulb size={16} />
            示范短句{expanded && " · 点击直接试测纠错"}
            <ChevronDown size={15} />
          </button>
          {expanded && (
            <div className="row">
              <div ref={strip} className="chips">
                {samples.map((text) => (
                  <button
                    key={text}
                    disabled={locked}
                    onClick={() => {
                      warn("");
                      send(text);
                    }}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <button
                aria-label="滚动示范短句"
                onClick={() => {
                  const el = strip.current!;
                  el.scrollTo({
                    left:
                      el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
                        ? 0
                        : el.scrollLeft + el.clientWidth * 0.75,
                    behavior: "smooth",
                  });
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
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
            className="record"
            onClick={microphone}
            disabled={locked && !recording}
          >
            <span className={recording ? "mic live" : "mic"}>
              {recording ? <Square fill="white" /> : <Mic size={31} />}
            </span>
            {recording ? (
              <>
                <span className="wave">
                  {Array.from({ length: 9 }, (_, i) => (
                    <i key={i} style={{ animationDelay: -i * 0.17 + "s" }} />
                  ))}
                </span>
                {new Date(seconds * 1000).toISOString().slice(14, 19)} ·
                点击结束录音
              </>
            ) : phase === "starting" ? (
              "正在打开麦克风…"
            ) : phase === "processing" ? (
              "正在识别…"
            ) : busy ? (
              "等待教练回复…"
            ) : (
              "点击开始录音"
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
          {!locked && (
            <button
              className="keyboard"
              onClick={() => {
                type(true);
                warn("");
                speech.stop();
              }}
            >
              <Keyboard size={23} />
              文字输入
            </button>
          )}
        </div>
      )}
    </footer>
  );
}
