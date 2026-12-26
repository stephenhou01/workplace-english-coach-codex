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
  p = applyTurn(p, "vivian", turn, day);
  saveProgress(p);
  assert.deepEqual(applyTurn(readProgress(), "vivian", turn, day), p);
  for (let i = 0; i < 25; i++)
    p = applyTurn(p, "vivian", { ...turn, id: String(i) }, day);
  assert.equal(p.characters.vivian.xp, 60);
  assert.equal(p.characters.vivian.turns.length, 20);
  assert.equal(
    applyTurn(p, "vivian", turn, "2026-01-02").characters.vivian.xp,
    70,
  );
  for (const change of [{ adult: false }, { focusMode: true }])
    assert.equal(
      applyTurn({ ...p, ...change }, "elena", turn).characters.elena.xp,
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
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { setItem() {}, removeItem() {} },
  });
  saveProgress(p);
  assert.deepEqual(
    [0, 29, 30, 119, 120, 299, 300].map(level),
    [1, 1, 2, 2, 3, 3, 4],
  );
});
test("10.2 #36 V3 migration, independent same-scenario partners and profile recovery", () => {
  const old = "wec.progress.v3",
    key = "wec.progress.v31";
  const store = new Map();
  let blocked = true;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => store.get(k) ?? null,
      setItem(k, v) {
        if (blocked) throw Error();
        store.set(k, v);
      },
      removeItem: (k) => store.delete(k),
    },
  });
  const pairs = {
    standup: "vivian",
    "client-followup": "chloe",
    pushback: "sophia",
    interview: "elena",
    "free-talk": "mia",
  };
  const legacy = {
    v: 3,
    adult: true,
    focusMode: false,
    last: "standup",
    practiceDays: ["2026-01-01"],
    characters: {},
  };
  const legacyFeedback = {
    ...feedback,
    highlight: undefined,
    affinity_delta: 2,
    affinity_reasons: [{ code: "speak", label: "敢开口", points: 2 }],
  };
  for (const [scenario, id] of Object.entries(pairs)) {
    legacy.characters[scenario] = {
      xp: 35,
      today: { date: "2026-01-01", gained: 5 },
      celebratedLevel: 2,
      turns: [{ ...turn, id, feedback: legacyFeedback }],
    };
  }
  store.set(old, JSON.stringify(legacy));
  blocked = true;
  const p = readProgress();
  assert.equal(store.has(old), true);
  assert.equal(store.has(key), false);
  assert.equal(p.v, 31);
  assert.deepEqual(
    [p.playerName, p.avatarId, p.lastScenario, p.lastCharacter],
    ["Alex", "male-1", "standup", "vivian"],
  );
  for (const id of Object.values(pairs)) {
    assert.equal(p.characters[id].xp, 35);
    assert.equal(p.characters[id].turns[0].id, id);
  }
  assert.equal(p.characters.harper, undefined);
  assert.equal(p.characters.vivian.turns[0].feedback.highlight, false);
  blocked = false;
  const updated = applyTurn(applyTurn(p, "harper", turn), "vivian", turn);
  saveProgress({ ...updated, playerName: "Jo 李", avatarId: "male-5" });
  assert.equal(store.has(old), false);
  const loaded = readProgress();
  assert.deepEqual([loaded.playerName, loaded.avatarId], ["Jo 李", "male-5"]);
  assert.equal(loaded.characters.harper.xp, 10);
  assert.equal(loaded.characters.vivian.xp, 45);
  assert.equal(loaded.characters.vivian.turns.length, 2);
  assert.equal(loaded.characters.harper.turns.length, 1);
  store.set(
    key,
    JSON.stringify({
      ...loaded,
      playerName: "http://x",
      avatarId: "../avatar",
    }),
  );
  const fixed = readProgress();
  assert.deepEqual([fixed.playerName, fixed.avatarId], ["Alex", "male-1"]);
  assert.deepEqual(fixed.characters, loaded.characters);
});
