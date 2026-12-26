import test from "node:test";
import assert from "node:assert/strict";
import {
  applyTurn,
  saveProgress,
  readProgress,
} from "../test-results/lib/progress.js";
import { level, score } from "../test-results/lib/affinity.js";
const text = "Thanks for your help.";
const feedback = {
  mode: "demo",
  reply_en: "How can I help?",
  reply_zh: "需要什么帮助？",
  grammar_notes: ["谢谢"],
  better_expressions: ["Thanks!", "Thank you!"].map((text) => ({
    text,
    tone: "更简洁",
    zh_hint: "感谢",
  })),
  is_natural: true,
  corrected_en: text,
  ...score({
    scenarioId: "standup",
    userText: text,
    grammarChanged: false,
    corrected_en: text,
    is_natural: true,
  }),
};
const turn = {
  text,
  at: 1,
  id: "a",
  source: "text",
  appliedAffinity: 0,
  feedback,
};
test("daily cap, deduplication across reloads, focus and local storage failures", () => {
  let stored = "{";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => stored, setItem: (_, v) => (stored = v) },
  });
  let p = { ...readProgress(), adult: true };
  const day = "2026-01-01";
  p = applyTurn(p, "standup", turn, day);
  saveProgress(p);
  assert.deepEqual(applyTurn(readProgress(), "standup", turn, day), p);
  for (let i = 0; i < 25; i++)
    p = applyTurn(p, "standup", { ...turn, id: String(i) }, day);
  assert.equal(p.characters.standup.xp, 60);
  assert.equal(p.characters.standup.turns.length, 20);
  assert.equal(
    applyTurn(p, "standup", turn, "2026-01-02").characters.standup.xp,
    70,
  );
  for (const change of [{ adult: false }, { focusMode: true }])
    assert.equal(
      applyTurn({ ...p, ...change }, "interview", turn).characters.interview.xp,
      0,
    );
  stored = JSON.stringify({
    ...p,
    adult: false,
    characters: { standup: { xp: -1 } },
  });
  assert.equal(readProgress().focusMode, true);
  Object.defineProperty(globalThis, "localStorage", {
    get() {
      throw Error();
    },
  });
  saveProgress(p);
  assert.deepEqual(readProgress(), p);
  assert.deepEqual(
    [0, 29, 30, 119, 120, 299, 300].map(level),
    [1, 1, 2, 2, 3, 3, 4],
  );
});
