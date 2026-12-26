import assert from "node:assert/strict";
export function check(r) {
  assert.ok(["demo", "live"].includes(r.mode));
  assert.equal(typeof r.is_natural, "boolean");
  assert.ok(
    r.reply_en && r.reply_zh && r.corrected_en && r.grammar_notes.length,
  );
  assert.ok([2, 3].includes(r.better_expressions.length));
  for (const item of r.better_expressions)
    assert.ok(
      item.text &&
        item.zh_hint &&
        ["更专业", "更委婉", "更简洁"].includes(item.tone),
    );
  assert.ok(!("off_topic" in r));
  assert.equal(typeof r.highlight, "boolean");
  if (r.highlight) assert.equal(r.mood, "wink");
  assert.ok(
    Number.isInteger(r.affinity_delta) &&
      r.affinity_delta >= 0 &&
      r.affinity_delta <= (r.highlight ? 14 : 12),
  );
  assert.equal(
    r.affinity_delta,
    r.affinity_reasons.reduce((sum, item) => sum + item.points, 0),
  );
  for (const item of r.affinity_reasons) {
    assert.ok(
      [
        "speak",
        "natural",
        "emotion",
        "voice",
        "practice",
        "highlight",
        "cap",
      ].includes(item.code),
    );
    assert.ok(Number.isInteger(item.points) && item.label);
  }
  assert.ok(
    ["normal", "happy", "wink", "teasing", "impressed"].includes(r.mood),
  );
  assert.ok(
    Number.isInteger(r.emotion_score) &&
      r.emotion_score >= 0 &&
      r.emotion_score <= 5,
  );
  assert.ok(
    r.emotion_tags.length <= 3 &&
      new Set(r.emotion_tags).size === r.emotion_tags.length,
  );
  for (const tag of r.emotion_tags)
    assert.ok(
      [
        "ownership",
        "empathy",
        "appreciation",
        "clarity",
        "initiative",
        "boundary",
        "curiosity",
        "confidence",
      ].includes(tag),
    );
  assert.match(r.emotion_comment, /\p{Script=Han}/u);
  assert.ok(r.emotion_comment.length <= 40);
  assert.match(r.character_reaction_en, /[a-z]/i);
  assert.ok(r.character_reaction_en.length <= 80);
  if (!r.is_natural)
    assert.doesNotMatch(
      r.character_reaction_en + " " + r.emotion_comment,
      /\b(perfect|flawless|great grammar|excellent english|like a native)\b|完美|毫无错误/i,
    );
}
