import { defaultCharacters as characters } from "./characters";
import { feedback, filled, integer, record } from "./validation";
import type { Progress, ScenarioId, Turn, Feedback } from "./types";
const key = "wec.progress.v3";
export function localDate(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
const date = (v: unknown) =>
  filled(v) &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  localDate(new Date(v + "T12:00:00")) === v;
function completed(t: unknown) {
  return (
    record(t) &&
    filled(t.id) &&
    filled(t.text) &&
    integer(t.at, 8640000000000000) &&
    (t.source === "text" || t.source === "sample" || t.source === "voice") &&
    !t.error &&
    feedback(t.feedback) &&
    integer(t.appliedAffinity, t.feedback.affinity_delta)
  );
}
function valid(p: unknown): p is Progress {
  return (
    record(p) &&
    p.v === 3 &&
    (p.adult === null || typeof p.adult === "boolean") &&
    typeof p.focusMode === "boolean" &&
    (p.last === undefined ||
      (filled(p.last) && Object.hasOwn(characters, p.last))) &&
    Array.isArray(p.practiceDays) &&
    p.practiceDays.length <= 60 &&
    p.practiceDays.every(date) &&
    record(p.characters) &&
    Object.entries(p.characters).every(
      ([id, c]) =>
        Object.hasOwn(characters, id) &&
        record(c) &&
        integer(c.xp, Number.MAX_SAFE_INTEGER) &&
        record(c.today) &&
        date(c.today.date) &&
        integer(c.today.gained, 60) &&
        integer(c.celebratedLevel, 4) &&
        c.celebratedLevel > 0 &&
        Array.isArray(c.turns) &&
        c.turns.length <= 20 &&
        c.turns.every(completed),
    )
  );
}
let memory: Progress | undefined;
export function readProgress(): Progress {
  if (memory) return memory;
  let data: unknown;
  try {
    data = JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    /* Storage may be unavailable. */
  }
  if (valid(data))
    return { ...data, focusMode: data.adult === false || data.focusMode };
  return {
    v: 3,
    adult: record(data) && data.adult === false ? false : null,
    focusMode: record(data) && data.adult === false,
    practiceDays: [],
    characters: {},
  };
}
export function saveProgress(p: Progress) {
  const next = { ...p, focusMode: p.adult === false || p.focusMode };
  try {
    localStorage.setItem(key, JSON.stringify(next));
    memory = undefined;
  } catch {
    memory = next;
  }
}
export function applyTurn(
  p: Progress,
  id: ScenarioId,
  turn: Turn & { feedback: Feedback },
  day = localDate(),
): Progress {
  const c = p.characters[id] ?? {
    xp: 0,
    celebratedLevel: 1,
    turns: [],
    today: { date: day, gained: 0 },
  };
  if (
    turn.error ||
    turn.appliedAffinity > 0 ||
    c.turns.some((t) => t.id === turn.id)
  )
    return p;
  const previous = c.today.date === day ? c.today.gained : 0;
  const appliedAffinity =
    p.adult === true && !p.focusMode
      ? Math.min(60 - previous, turn.feedback.affinity_delta)
      : 0;
  const turns = [...c.turns, { ...turn, appliedAffinity }].slice(-20);
  const practiceDays =
    turn.feedback.emotion_score > 0
      ? [...new Set([...p.practiceDays, day])].slice(-60)
      : p.practiceDays;
  return {
    ...p,
    practiceDays,
    characters: {
      ...p.characters,
      [id]: {
        ...c,
        xp: c.xp + appliedAffinity,
        today: { date: day, gained: previous + appliedAffinity },
        turns,
      },
    },
  };
}
