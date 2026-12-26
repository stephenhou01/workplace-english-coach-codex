"use client";
import { useState, useEffect, useRef } from "react";
import ChatWindow, { type Pending } from "@/components/ChatWindow";
import { defaultCharacters as characters } from "@/lib/characters";
import { feedback } from "@/lib/validation";
import { level } from "@/lib/affinity";
import type { Mode, ScenarioId, Progress } from "@/lib/types";

import CharacterLobby from "@/components/CharacterLobby";
import ConsentSheet from "@/components/ConsentSheet";
import MoreMenu from "@/components/MoreMenu";
import BreakReminder from "@/components/BreakReminder";
import {
  readProgress,
  saveProgress,
  applyTurn,
  localDate,
} from "@/lib/progress";

export default function Home() {
  const [active, select] = useState<ScenarioId>();
  const [progress, setProgress] = useState<Progress>();
  const current = useRef<Progress>(undefined);
  const [consent, ask] = useState<ScenarioId>();
  const [reset, bump] = useState(0);
  const [rate, setRate] = useState(1);
  const [auto, setAuto] = useState(false);
  const [mode, setMode] = useState<Mode>();
  function save(p: Progress) {
    current.current = p;
    setProgress(p);
    saveProgress(p);
  }
  const [drafts, setDrafts] = useState<Partial<Record<ScenarioId, Pending>>>(
    {},
  );
  const requests = useRef(new Map<ScenarioId, AbortController>());
  useEffect(() => {
    function sync() {
      const p = readProgress();
      current.current = p;
      setProgress(p);
      const slug = new URLSearchParams(location.search).get("with");
      const id = Object.values(characters).find(
        (c) => c.slug === slug || c.scenarioId === slug,
      )?.scenarioId;
      ask(p.adult === null ? id : undefined);
      select(p.adult === null ? undefined : id);
      if (id && p.adult !== null && p.last !== id) save({ ...p, last: id });
    }
    sync();
    window.addEventListener("popstate", sync);
    function onStorage(e: StorageEvent) {
      if (e.key === "wec.progress.v3" && readProgress().adult === false) sync();
    }
    window.addEventListener("storage", onStorage);
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setMode(d.mode === "live" ? "live" : "demo"))
      .catch(() => {});

    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  if (!progress) return null;
  const p = progress;
  function enter(id: ScenarioId, adult = p.adult) {
    if (adult === null) return ask(id);
    if (new URLSearchParams(location.search).has("with"))
      history.replaceState(null, "", "/");
    history.pushState({ fromLobby: true }, "", "/?with=" + characters[id].slug);
    save({ ...p, adult, focusMode: !adult || p.focusMode, last: id });
    ask(undefined);
    select(id);
  }
  function back() {
    ask(undefined);
    select(undefined);
    if (history.state?.fromLobby) history.back();
    else history.replaceState(null, "", "/");
  }
  function toggle() {
    if (p.adult) save({ ...p, focusMode: !p.focusMode });
  }
  const reminder = <BreakReminder back={back} />;
  if (!active)
    return (
      <>
        {reminder}
        <CharacterLobby
          progress={p}
          mode={mode}
          enter={enter}
          toggle={toggle}
        />
        {consent && (
          <ConsentSheet
            close={back}
            accept={(adult) => enter(consent, adult)}
          />
        )}
      </>
    );
  const id = active;
  const c = characters[id],
    state = p.characters[id],
    turns = state?.turns ?? [],
    xp = p.focusMode ? 0 : (state?.xp ?? 0);
  function restart() {
    requests.current.get(id)?.abort();
    requests.current.delete(id);
    setDrafts((all) => ({ ...all, [id]: undefined }));
    if (state)
      save({
        ...p,
        characters: { ...p.characters, [id]: { ...state, turns: [] } },
      });
    bump((n) => n + 1);
  }
  function clear() {
    requests.current.forEach((r) => r.abort());
    requests.current.clear();
    setDrafts({});
    save({
      v: 3,
      adult: p.adult === false ? false : null,
      focusMode: p.adult === false,
      characters: {},
      practiceDays: [],
    });
    back();
  }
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

      const { id: turnId, text, source, at } = t;
      const latest = current.current!;
      const next = applyTurn(
        p.focusMode ? { ...latest, focusMode: true } : latest,
        id,
        { id: turnId, text, source, at, appliedAffinity: 0, feedback: data },
      );
      const updated = next.characters[id]!;
      const lv = level(updated.xp);
      save({
        ...next,
        focusMode: latest.focusMode,
        characters: {
          ...next.characters,
          [id]: { ...updated, celebratedLevel: lv },
        },
      });
    } catch {
      if (!controller.signal.aborted) update({ ...t, error: true });
    } finally {
      if (requests.current.get(id) === controller) requests.current.delete(id);
    }
  }
  return (
    <>
      {reminder}
      <ChatWindow
        capped={state?.today.date === localDate() && state.today.gained === 60}
        key={id + reset}
        xp={xp}
        focus={p.focusMode}
        back={back}
        rate={rate}
        auto={auto}
        menu={
          <MoreMenu
            focus={p.focusMode}
            locked={!p.adult}
            toggle={toggle}
            rate={rate}
            auto={auto}
            setRate={setRate}
            setAuto={setAuto}
            restart={restart}
            clear={clear}
          />
        }
        c={c}
        turns={turns}
        pending={drafts[id]}
        mode={mode}
        submit={submit}
      />
    </>
  );
}
