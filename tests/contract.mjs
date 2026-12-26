import assert from "node:assert/strict";
export function check(r) {
  assert.ok(
    Number.isInteger(r.affinity_delta) &&
      r.affinity_delta >= 0 &&
      r.affinity_delta <= 12,
  );
  assert.equal(
    r.affinity_delta,
    r.affinity_reasons.reduce((sum, item) => sum + item.points, 0),
  );
  for (const item of r.affinity_reasons) {
    assert.ok(
      ["speak", "natural", "emotion", "voice", "practice", "cap"].includes(
        item.code,
      ),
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
