"use client";
import { useState, useEffect, useRef } from "react";
import ChatWindow, { type Pending } from "@/components/ChatWindow";
import { characters } from "@/lib/characters";
import { feedback } from "@/lib/validation";
import { level } from "@/lib/affinity";
import type { Mode, ScenarioId, Turn } from "@/lib/types";

export default function Home() {
  const [id, select] = useState<ScenarioId>("standup");
  const [mode, setMode] = useState<Mode>();
  const [sessions, setSessions] = useState<Partial<Record<ScenarioId, Turn[]>>>(
    {},
  );
  const [drafts, setDrafts] = useState<Partial<Record<ScenarioId, Pending>>>(
    {},
  );
  const requests = useRef(new Map<ScenarioId, AbortController>());
  useEffect(() => {
    const slug = new URLSearchParams(location.search).get("with");
    select(
      Object.values(characters).find((c) => c.slug === slug)?.scenarioId ??
        "standup",
    );
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setMode(d.mode === "live" ? "live" : "demo"))
      .catch(() => {});
  }, []);
  const c = characters[id],
    turns = sessions[id] ?? [],
    xp = 0;
  async function submit(t: Pending) {
    if (requests.current.has(id)) return;
    const controller = new AbortController();
    requests.current.set(id, controller);
    const update = (value?: Pending) =>
      setDrafts((all) => ({ ...all, [id]: value }));
    update({ ...t, error: false });
    const affinityLevel = level(xp);
    const history = [
      { role: "assistant", text: c.greetings[affinityLevel - 1][0] },
      ...turns.flatMap((turn) =>
        turn.feedback
          ? [
              { role: "user", text: turn.text },
              { role: "assistant", text: turn.feedback.reply_en },
            ]
          : [],
      ),
    ].slice(-12);
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenarioId: id,
          userText: t.text,
          history,
          inputSource: t.source,
          practiceTarget: t.practiceTarget,
          affinityLevel,
        }),
        signal: controller.signal,
      });
      const data: unknown = await res.json();
      if (!res.ok || !feedback(data)) throw Error();
      if (controller.signal.aborted) return;
      update();
      const completed = { ...t, error: false, feedback: data };
      setSessions((all) => ({ ...all, [id]: [...turns, completed] }));
    } catch {
      if (!controller.signal.aborted) update({ ...t, error: true });
    } finally {
      if (requests.current.get(id) === controller) requests.current.delete(id);
    }
  }
  return (
    <ChatWindow
      key={id}
      c={c}
      turns={turns}
      pending={drafts[id]}
      mode={mode}
      submit={submit}
    />
  );
}
