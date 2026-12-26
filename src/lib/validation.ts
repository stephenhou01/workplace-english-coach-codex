import {
  moods,
  tags,
  reasonCodes,
  type Learning,
  type Feedback,
  type Emotion,
  type EmotionTag,
} from "./types";
export const record = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
export const filled = (v: unknown): v is string =>
  typeof v === "string" && !!v.trim();
export const integer = (v: unknown, max: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;
export function learning(v: unknown): v is Omit<Learning, "mode"> {
  return (
    record(v) &&
    [v.reply_en, v.reply_zh, v.corrected_en].every(filled) &&
    typeof v.is_natural === "boolean" &&
    Array.isArray(v.grammar_notes) &&
    v.grammar_notes.length > 0 &&
    v.grammar_notes.every(filled) &&
    Array.isArray(v.better_expressions) &&
    [2, 3].includes(v.better_expressions.length) &&
    v.better_expressions.every(
      (e) =>
        record(e) &&
        filled(e.text) &&
        filled(e.zh_hint) &&
        filled(e.tone) &&
        ["更专业", "更简洁", "更委婉"].includes(e.tone),
    )
  );
}
export function emotion(v: unknown): v is Emotion {
  return (
    record(v) &&
    Array.isArray(v.emotion_tags) &&
    v.emotion_tags.length <= 3 &&
    new Set(v.emotion_tags).size === v.emotion_tags.length &&
    v.emotion_tags.every((tag): tag is EmotionTag => tags.includes(tag)) &&
    filled(v.character_reaction_en) &&
    /[a-z]/i.test(v.character_reaction_en) &&
    !/[\p{Script=Han}]/u.test(v.character_reaction_en) &&
    v.character_reaction_en.length <= 80 &&
    filled(v.emotion_comment) &&
    /\p{Script=Han}/u.test(v.emotion_comment) &&
    v.emotion_comment.length <= 40
  );
}
export function feedback(v: unknown): v is Feedback {
  return (
    learning(v) &&
    emotion(v) &&
    record(v) &&
    (v.mode === "demo" || v.mode === "live") &&
    moods.some((m) => m === v.mood) &&
    (v.highlight === undefined || typeof v.highlight === "boolean") &&
    integer(v.affinity_delta, v.highlight ? 14 : 12) &&
    integer(v.emotion_score, 5) &&
    Array.isArray(v.affinity_reasons) &&
    v.affinity_reasons.every(
      (r) =>
        record(r) &&
        reasonCodes.some((c) => c === r.code) &&
        filled(r.label) &&
        Number.isInteger(r.points),
    ) &&
    v.affinity_reasons.reduce((sum, r) => sum + r.points, 0) ===
      v.affinity_delta
  );
}

export function validName(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const name = value.trim();
  return /^[\p{Script=Han}a-zA-Z0-9 ·'-]{1,16}$/u.test(name) ? name : undefined;
}
