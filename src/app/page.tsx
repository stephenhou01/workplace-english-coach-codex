"use client";
import { useState, useEffect, useRef } from "react";
import ChatWindow, { type Pending } from "@/components/ChatWindow";
import { characters, greetingFor, isCharacterId } from "@/lib/characters";
import { feedback } from "@/lib/validation";
import { level } from "@/lib/affinity";
import type { Mode, CharacterId, Progress } from "@/lib/types";

import PlayerProfile from "@/components/PlayerProfile";
import { scenarios } from "@/lib/scenarios";
import CharacterLobby, { type LobbyView } from "@/components/CharacterLobby";
import ConsentSheet from "@/components/ConsentSheet";
import MoreMenu from "@/components/MoreMenu";
import BreakReminder from "@/components/BreakReminder";
import {
  readProgress,
  defaultPlayer,
  progressKey,
  saveProgress,
  applyTurn,
  localDate,
} from "@/lib/progress";

// Both direct links and gallery picks need the same two Back destinations.
function pushChat(id: CharacterId) {
  const view = characters[id].scenarioId;
  if (history.state?.lobby) history.replaceState({ lobby: view }, "", "/");
  else {
    if (location.search) history.replaceState(null, "", "/");
    history.pushState({ lobby: view }, "", "/");
  }
  history.pushState({ fromLobby: true }, "", "/?with=" + id);
}

export default function Home() {
  const [active, select] = useState<CharacterId>();
  const [progress, setProgress] = useState<Progress>();
  const current = useRef<Progress>(undefined);
  const [view, setView] = useState<LobbyView>();
  const [consent, ask] = useState<CharacterId | "profile">();
  const [editing, edit] = useState(false);
  const [reset, bump] = useState(0);
  const [rate, setRate] = useState(1);
  const [auto, setAuto] = useState(false);
  const [mode, setMode] = useState<Mode>();
  function save(p: Progress) {
    current.current = p;
    setProgress(p);
    saveProgress(p);
  }
  const [drafts, setDrafts] = useState<Partial<Record<CharacterId, Pending>>>(
    {},
  );
  const requests = useRef(new Map<CharacterId, AbortController>());
  useEffect(() => {
    function sync() {
      const p = readProgress();
      current.current = p;
      setProgress(p);
      const slug = new URLSearchParams(location.search).get("with");
      const id = isCharacterId(slug) ? slug : undefined;
      if (id && !history.state?.fromLobby) pushChat(id);
      const lobby = history.state?.lobby;
      setView(
        slug !== null
          ? undefined
          : lobby === "gallery"
            ? lobby
            : scenarios.find((s) => s.id === lobby)?.id,
      );
      edit(false);
      ask(p.adult === null ? id : undefined);
      select(p.adult === null ? undefined : id);
      if (id && p.adult !== null && p.lastCharacter !== id)
        save({
          ...p,
          lastCharacter: id,
          lastScenario: characters[id].scenarioId,
        });
    }
    // Let App Router install its history handlers before creating direct-link entries.
    queueMicrotask(sync);
    window.addEventListener("popstate", sync);
    function onStorage(e: StorageEvent) {
      if (e.key === progressKey && readProgress().adult === false) sync();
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
  function enter(id: CharacterId, adult = p.adult, profile = p) {
    if (adult === null) return ask(id);
    if (new URLSearchParams(location.search).get("with") !== id) pushChat(id);
    save({
      ...profile,
      adult,
      focusMode: !adult || p.focusMode,
      lastCharacter: id,
      lastScenario: characters[id].scenarioId,
    });
    ask(undefined);
    select(id);
  }
  function back() {
    edit(false);
    ask(undefined);
    if (history.state?.fromLobby) history.back();
  }
  function browse(next: NonNullable<LobbyView>) {
    if (view) history.replaceState({ lobby: next }, "", "/");
    else history.pushState({ lobby: next }, "", "/");
    setView(next);
  }
  function toggle() {
    if (p.adult) save({ ...p, focusMode: !p.focusMode });
  }
  const reminder = <BreakReminder back={back} />;
  const profile = editing && p.adult !== false && (
    <PlayerProfile
      player={p}
      close={() => {
        if (consent) back();
        else edit(false);
      }}
      save={(value) => {
        edit(false);
        const next = { ...p, ...value };
        if (consent && consent !== "profile") enter(consent, true, next);
        else {
          ask(undefined);
          save({ ...next, adult: true });
        }
      }}
    />
  );
  if (!active)
    return (
      <>
        {reminder}
        {profile}
        <CharacterLobby
          view={view}
          browse={browse}
          back={() => history.back()}
          edit={() => (p.adult ? edit(true) : ask("profile"))}
          progress={p}
          mode={mode}
          enter={enter}
          toggle={toggle}
        />
        {consent && !editing && (
          <ConsentSheet
            close={back}
            accept={(adult) => {
              if (adult) edit(true);
              else if (consent === "profile") {
                ask(undefined);
                save({ ...p, adult: false, focusMode: true });
              } else enter(consent, false);
            }}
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
      v: 31,
      ...defaultPlayer,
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
      {
        role: "assistant",
        text: greetingFor(c, affinityLevel, p.playerName)[0],
      },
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
          scenarioId: c.scenarioId,
          characterId: id,
          playerName: p.playerName,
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
      {profile}
      <ChatWindow
        player={p}
        capped={state?.today.date === localDate() && state.today.gained === 60}
        key={id + reset}
        xp={xp}
        focus={p.focusMode}
        back={back}
        rate={rate}
        auto={auto}
        menu={
          <MoreMenu
            edit={() => edit(true)}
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
