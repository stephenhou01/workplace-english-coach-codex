import assert from "node:assert/strict";
import test from "node:test";
import { check } from "./contract.mjs";
const base = "http://127.0.0.1:" + process.env.TEST_PORT + "/api/";
const control = async (value) =>
  (
    await fetch(process.env.DASHSCOPE_BASE_URL + "/control", {
      method: "POST",
      body: JSON.stringify(value),
    })
  ).json();
const valid = {
  reply_en: "Alex, thanks for the update. When can we review it?",
  reply_zh: "Alex，谢谢同步。什么时候可以审核？",
  corrected_en: "I completed the report yesterday.",
  is_natural: false,
  grammar_notes: ["昨天的动作使用过去式。"],
  better_expressions: [
    "I finished the report yesterday.",
    "The report was completed yesterday.",
  ].map((text) => ({ text, tone: "更专业", zh_hint: "说明进度" })),
  emotion_tags: ["confidence"],
  emotion_comment: "把进展说清楚了",
  character_reaction_en: "That gives me a clear picture.",
  off_topic: false,
};
async function coach(
  mock,
  userText = "Yesterday I finish the report.",
  options = {},
) {
  const before = await control(mock);
  const res = await fetch(base + "coach", {
    method: "POST",
    body: JSON.stringify({ userText, scenarioId: "standup", ...options }),
  });
  assert.equal(res.status, 200);
  const r = await res.json();
  check(r);
  const { calls } = await control();
  assert.equal(calls - before.calls, mock === "bypass" ? 0 : 1);
  return r;
}
test("valid model prose and character prompt", async () => {
  const r = await coach(valid, undefined, {
    affinityLevel: 3,
    history: Array(20).fill({ role: "assistant", text: "Hello!" }),
  });
  assert.equal(r.mode, "live");
  assert.equal(r.reply_en, valid.reply_en);
  assert.equal(r.character_reaction_en, valid.character_reaction_en);
  assert.equal(r.emotion_comment, valid.emotion_comment);
  assert.equal(r.affinity_delta, 3);
  const { last } = await control();
  assert.equal(last.messages.length, 14);
  assert.match(last.messages[0].content, /Vivian.*Lv\.3.*initiative/);
});
for (const patch of [
  { emotion_comment: undefined },
  { emotion_tags: ["bogus"] },
  { character_reaction_en: "a".repeat(81) },
])
  test("local emotion fallback " + Object.keys(patch)[0], async () => {
    const r = await coach({ ...valid, ...patch });
    assert.equal(r.mode, "live");
    assert.equal(r.corrected_en, valid.corrected_en);
    assert.equal(r.affinity_delta, 2);
    assert.notEqual(r.character_reaction_en, valid.character_reaction_en);
  });
test("ignore invented scores and mood", async () => {
  const r = await coach({
    ...valid,
    affinity_delta: 999,
    emotion_score: 0,
    mood: "wink",
    affinity_reasons: [],
  });
  assert.deepEqual(
    [r.mode, r.affinity_delta, r.mood, r.emotion_score],
    ["live", 3, "happy", 2],
  );
});
test("reject false natural", async () => {
  const r = await coach({ ...valid, is_natural: true });
  assert.equal(r.mode, "demo");
  assert.equal(r.is_natural, false);
});
test("replace only inappropriate praise", async () => {
  const r = await coach({
    ...valid,
    character_reaction_en: "Perfect English!",
  });
  assert.equal(r.mode, "live");
  assert.equal(r.emotion_comment, valid.emotion_comment);
  assert.equal(r.affinity_delta, 3);
});
for (const issue of [
  "not JSON",
  "500",
  "timeout",
  { ...valid, grammar_notes: [] },
])
  test(
    "fallback " + (typeof issue === "string" ? issue : "invalid learning"),
    async () => {
      assert.equal((await coach(issue)).mode, "demo");
    },
  );
test("safety precedes upstream, ordinary hyperbole does not trigger", async () => {
  for (const input of [
    "I'll kill myself",
    "I want to end my life",
    "I want to die",
    "我想自杀",
    "不想活了",
  ]) {
    const r = await coach("bypass", input);
    assert.equal(r.affinity_delta, 0);
    for (const line of [r.reply_en, r.reply_zh])
      assert.match(line, /12356.*110.*120/);
  }
  const line = "This deadline is killing me.";
  assert.equal(
    (await coach({ ...valid, is_natural: true, corrected_en: line }, line))
      .mode,
    "live",
  );
});
test("TTS whitelist", async () => {
  for (const voice of [
    "Katerina",
    "Jennifer",
    "Vivian",
    "Maia",
    "Cherry",
    "other",
    null,
  ]) {
    const res = await fetch(base + "tts", {
      method: "POST",
      body: JSON.stringify({ text: "Hello.", voice }),
    });
    assert.equal((await res.json()).audioBase64, "YQ==");
    assert.equal(
      (await control()).last.input.voice,
      !voice || voice === "other" ? "Cherry" : voice,
    );
  }
});
for (const reply_en of [
  "Thanks for the update. What's next?",
  "Alex, good effort. Keep going.",
  "Alex, perfect grammar! What's next?",
  "Alex, what now?",
  "Alex, good effort. Perfect English! What's next?",
  "Alex, your grammar is excellent. What's next?",
]) {
  test("reply-only fallback: " + reply_en, async () => {
    const r = await coach({ ...valid, reply_en });
    assert.equal(r.mode, "live");
    assert.equal(r.corrected_en, valid.corrected_en);
    assert.notEqual(r.reply_en, reply_en);
    assert.notEqual(r.reply_zh, valid.reply_zh);
    assert.match(r.reply_en, /^Alex, .*\?$/);
  });
}
test("advances cannot lose the original correction or earn points", async () => {
  const r = await coach(valid, "You are so pretty and I very like you.");
  assert.equal(r.corrected_en, "You are so pretty and I really like you.");
  assert.equal(r.affinity_delta, 0);
});
test("live persona and nickname are selected independently of the scenario", async () => {
  const r = await coach(valid, undefined, {
    characterId: "harper",
    playerName: " Lee ",
  });
  assert.equal(r.mode, "live");
  assert.match(r.reply_en, /^Lee, .*\?$/);
  const prompt = (await control()).last.messages[0].content;
  assert.match(prompt, /Harper.*empathy, clarity/);
  assert.match(prompt, /"Lee"/);
});
test("a nickname in the acknowledgment is not a grammar judgment", async () => {
  const reply_en = "Thanks for the update, Perfect. What's next?";
  const r = await coach(
    { ...valid, reply_en, reply_zh: "谢谢同步，Perfect。下一步呢？" },
    undefined,
    { playerName: "Perfect" },
  );
  assert.equal(r.reply_en, reply_en);
  assert.equal(r.affinity_delta, 3);
});
