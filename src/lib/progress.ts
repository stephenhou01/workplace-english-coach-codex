import { defaultCharacters, isCharacterId, characters } from "./characters";
import { validName, feedback, filled, integer, record } from "./validation";
import {
  avatars,
  type Player,
  type Progress,
  type ScenarioId,
  type CharacterId,
  type Turn,
  type Feedback,
} from "./types";
export const progressKey = "wec.progress.v31";
const legacyKey = "wec.progress.v3";
export const defaultPlayer: Player = { playerName: "Alex", avatarId: "male-1" };
function player(data: Record<string, unknown>): Player {
  const avatarId = data.avatarId;
  return {
    playerName: validName(data.playerName) ?? defaultPlayer.playerName,
    avatarId:
      typeof avatarId === "string" && Object.hasOwn(avatars, avatarId)
        ? (avatarId as Player["avatarId"])
        : defaultPlayer.avatarId,
  };
}
function scenario(id: unknown): id is ScenarioId {
  return typeof id === "string" && Object.hasOwn(defaultCharacters, id);
}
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
function validState(p: unknown): p is Progress {
  return (
    record(p) &&
    p.v === 31 &&
    (p.adult === null || typeof p.adult === "boolean") &&
    typeof p.focusMode === "boolean" &&
    (p.lastScenario === undefined || scenario(p.lastScenario)) &&
    (p.lastCharacter === undefined ||
      (isCharacterId(p.lastCharacter) &&
        characters[p.lastCharacter].scenarioId === p.lastScenario)) &&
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
function migrate(data: unknown) {
  if (!record(data) || data.v !== 3 || !record(data.characters)) return;
  const mapped: Record<string, unknown> = {};
  for (const [id, state] of Object.entries(data.characters)) {
    if (!scenario(id)) return;
    if (!record(state) || !Array.isArray(state.turns)) return;
    const turns = state.turns.map((turn: unknown) => {
      if (!record(turn) || !record(turn.feedback)) return turn;
      return { ...turn, feedback: { ...turn.feedback, highlight: false } };
    });
    mapped[defaultCharacters[id].slug] = { ...state, turns };
  }
  const last = scenario(data.last) ? data.last : undefined;
  return {
    v: 31,
    ...defaultPlayer,
    adult: data.adult,
    focusMode: data.focusMode,
    practiceDays: data.practiceDays,
    characters: mapped,
    lastScenario: last,
    lastCharacter: last && defaultCharacters[last].slug,
  };
}
let memory: Progress | undefined;
export function readProgress(): Progress {
  if (memory) return memory;
  let data: unknown;
  try {
    const raw = localStorage.getItem(progressKey);
    data = JSON.parse(raw ?? localStorage.getItem(legacyKey) ?? "null");
    const candidate = raw === null ? migrate(data) : data;
    if (record(candidate)) {
      const next = { ...candidate, ...player(candidate) };
      if (validState(next)) {
        next.focusMode ||= next.adult === false;
        if (raw === null) saveProgress(next);
        return next;
      }
    }
  } catch {
    /* Storage may be unavailable. */
  }
  const minor = record(data) && data.adult === false;
  return {
    v: 31,
    ...defaultPlayer,
    adult: minor ? false : null,
    focusMode: minor,
    practiceDays: [],
    characters: {},
  };
}
export function saveProgress(p: Progress) {
  const next = { ...p, focusMode: p.adult === false || p.focusMode };
  try {
    localStorage.setItem(progressKey, JSON.stringify(next));
    memory = undefined;
  } catch {
    memory = next;
    return;
  }
  try {
    localStorage.removeItem(legacyKey);
  } catch {
    /* The new key takes precedence. */
  }
}
export function applyTurn(
  p: Progress,
  id: CharacterId,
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
