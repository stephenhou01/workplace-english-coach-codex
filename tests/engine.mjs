import assert from "node:assert/strict";
import test from "node:test";
import { correct, demoCoach } from "../test-results/lib/demo-coach.js";
import { characters } from "../test-results/lib/characters.js";
import { score } from "../test-results/lib/affinity.js";
test("speech, repeat and conservative no-diff handling", () => {
  for (const c of Object.values(characters)) {
    for (const line of [...c.corrections, c.samples[2], ...c.winkExamples]) {
      const spoken = correct(line.toLowerCase().replace(/[.,!?]/g, ""), {
        spoken: true,
      });
      assert.equal(spoken.is_natural, true, line);
      assert.doesNotMatch(spoken.grammar_notes.join(""), /书写/);
    }
  }
  const unknown = correct("The room looks quiet.");
  assert.equal(unknown.is_natural, false);
  assert.equal(unknown.grammarChanged, false);
  assert.doesNotMatch(unknown.grammar_notes.join(""), /语法修正/);
});
test("practice needs both grammar and word similarity", () => {
  for (const [userText, hit] of [
    ["Yesterday I finish the report.", false],
    ["Yesterday I finished my report.", true],
    ["I finished the report yesterday.", false],
  ]) {
    const result = score({
      userText,
      scenarioId: "standup",
      ...correct(userText),
      practiceTarget: "Yesterday I finished the report.",
    });
    assert.equal(
      result.affinity_reasons.some((r) => r.code === "practice"),
      hit,
    );
  }
});
for (const id of Object.keys(characters))
  test(id + " rolling five distinct questions", () => {
    const history = [];
    for (let i = 0; i < 15; i++) {
      const r = demoCoach({
        scenarioId: id,
        inputSource: "text",
        userText: i % 2 ? "The delay is short." : "Let's discuss it.",
        history: history.map((text) => ({ role: "assistant", text })),
      });
      assert.match(r.reply_en, /^Alex, /);
      assert.ok(!history.slice(-4).includes(r.reply_en));
      assert.ok(
        r.reply_en.endsWith("?") &&
          r.reply_en.split(" ").length <= 36 &&
          r.reply_zh.endsWith("？"),
      );
      history.push(r.reply_en);
    }
  });
