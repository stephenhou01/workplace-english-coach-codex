"use client";

import { useEffect, useRef, useState } from "react";
import { AudioLines, RotateCcw, Gauge, X } from "lucide-react";
import { scenarios } from "@/lib/scenarios";
import type { Feedback, Message, Mode, ScenarioId, Turn } from "@/lib/types";
import ScenarioSwitcher from "@/components/ScenarioSwitcher";
import MessageList from "@/components/MessageList";
import BottomControlBar from "@/components/BottomControlBar";
import { SpeechContext, useSpeech } from "@/components/speech";

export default function Home() {
  const [scenario, select] = useState(scenarios[0]);
  const [sessions, setSessions] = useState<Partial<Record<ScenarioId, Turn[]>>>(
    {},
  );
  const [mode, setMode] = useState<Mode>();
  const [bannerDismissed, dismissBanner] = useState(false);
  const [rate, setRate] = useState(1);
  const [reset, setReset] = useState(0);
  const requests = useRef(new Map<ScenarioId, AbortController>());
  const { id } = scenario;
  const turns = sessions[id] ?? [];
  const last = turns.at(-1);
  const speech = useSpeech(mode, rate);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((data) => setMode(data.mode))
      .catch(() => {});
  }, []);

  async function send(text: string, retry = false) {
    if (requests.current.has(id) || !text.trim()) return;
    speech.stop();
    const controller = new AbortController();
    requests.current.set(id, controller);
    const previous = retry ? turns.slice(0, -1) : turns;
    const meta =
      retry && last
        ? last
        : {
            id: crypto.randomUUID(),
            at: Date.now(),
            source: "text" as const,
            appliedAffinity: 0,
          };
    function update(turn: Pick<Turn, "text" | "feedback" | "error">) {
      setSessions((all) => ({
        ...all,
        [id]: [...previous, { ...meta, error: false, ...turn }],
      }));
    }
    update({ text });
    const history: Message[] = [{ role: "assistant", text: scenario.opening }];
    for (const turn of previous)
      if (turn.feedback)
        history.push(
          { role: "user", text: turn.text },
          { role: "assistant", text: turn.feedback.reply_en },
        );
    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: id,
          userText: text,
          history: history.slice(-12),
        }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const feedback: Feedback = await response.json();
      if (!controller.signal.aborted) update({ text, feedback });
    } catch {
      if (!controller.signal.aborted) update({ text, error: true });
    } finally {
      if (requests.current.get(id) === controller) requests.current.delete(id);
    }
  }

  function restart() {
    speech.stop();
    requests.current.get(id)?.abort();
    requests.current.delete(id);
    setSessions((all) => ({ ...all, [id]: [] }));
    setReset((n) => n + 1);
  }

  return (
    <SpeechContext.Provider value={speech}>
      <header>
        <div className="wrap flex items-center justify-between">
          <h1>
            <span className="logo">
              <AudioLines size={24} />
            </span>
            职场英语口语教练
          </h1>
          <div className="flex items-center gap-4">
            {(last?.feedback?.mode ?? mode) === "demo" && (
              <span className="demo">
                <i />
                <span>Demo Mode</span>演示模式
              </span>
            )}
            <label className="speed">
              <Gauge size={17} />
              <span>语速</span> {rate}×
              <select
                aria-label="朗读语速"
                value={rate}
                onChange={(e) => {
                  speech.stop();
                  setRate(Number(e.target.value));
                }}
              >
                {[0.75, 1, 1.25].map((n) => (
                  <option key={n} value={n}>
                    {n}×
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>
      {mode === "demo" && !bannerDismissed && (
        <div className="demo-banner">
          <div className="wrap">
            当前为演示模式（本地智能纠错 + 浏览器朗读），配置百炼 API Key
            后自动切换实时语音接口
            <button
              aria-label="关闭演示模式提示"
              onClick={() => dismissBanner(true)}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
      <main className="wrap">
        <ScenarioSwitcher
          active={id}
          choose={(s) => {
            speech.stop();
            select(s);
          }}
        />
        <section className="desk" key={id + reset}>
          <div className="intro">
            <div>
              <h2>
                {scenario.name} <span>{scenario.title}</span>
              </h2>
              <p>{scenario.description}</p>
            </div>
            <button onClick={restart} aria-label="重新开始本场景">
              <RotateCcw size={16} />
              <span>重新开始</span>
            </button>
          </div>
          <MessageList
            scenario={scenario}
            turns={turns}
            retry={() => last && send(last.text, true)}
          />
          <BottomControlBar
            mode={mode}
            hasTurns={turns.length > 0}
            samples={scenario.samples}
            busy={!!last && !last.feedback && !last.error}
            send={send}
          />
        </section>
      </main>
    </SpeechContext.Provider>
  );
}
