// Run against a local production server without DASHSCOPE_API_KEY.
import assert from "node:assert/strict";
import test from "node:test";

const api = `http://127.0.0.1:${process.env.TEST_PORT ?? 3099}/api/`;
async function post(path, body) {
  const response = await fetch(api + path, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  assert.equal(response.status, 200);
  return response.json();
}

test("demo status and speech fallbacks", async () => {
  const status = await (await fetch(api + "status")).json();
  assert.deepEqual(status, {
    mode: "demo",
    model: status.model,
    asrAvailable: false,
    ttsAvailable: false,
  });
  assert.ok(status.model);
  const data = new FormData();
  data.append("audio", new Blob(["test"], { type: "audio/webm" }), "test.webm");
  assert.deepEqual(await post("asr", data), {
    mode: "demo",
    text: "",
    fallbackRequired: true,
    message: "当前为演示模式，请使用浏览器语音识别或文字输入",
  });
  assert.deepEqual(await post("tts", { text: "Hello." }), {
    mode: "demo",
    fallbackBrowserTts: true,
  });
});

for (const [userText, expected] of [
  [
    "Yesterday I go to client office and discuss about the delay, I very sorry.",
    "Yesterday I went to the client's office and discussed the delay. I'm very sorry.",
  ],
  ["She have meeting tomorrow.", "She has a meeting tomorrow."],
  ["We needs more time.", "We need more time."],
  ["I am software engineer.", "I am a software engineer."],
  [
    "Because we are busy, so we need more time.",
    "Because we are busy, we need more time.",
  ],
  [
    "According to my opinion, we should return back tomorrow.",
    "In my opinion, we should return tomorrow.",
  ],
  ["I look forward to meet you.", "I look forward to meeting you."],
  ["I look forward to meeting you.", "I look forward to meeting you."],
  ["I finished the report yesterday.", "I finished the report yesterday."],
]) {
  test(userText, async () => {
    const data = await post("coach", {
      scenarioId: "client-followup",
      userText,
      history: [],
    });
    assert.equal(data.mode, "demo");
    assert.equal(data.corrected_en, expected);
    if (userText !== expected) assert.equal(data.is_natural, false);
    if (userText === "I finished the report yesterday.")
      assert.equal(data.is_natural, true);
    assert.ok(data.reply_en && data.reply_zh && data.grammar_notes.length);
    assert.ok([2, 3].includes(data.better_expressions.length));
    for (const item of data.better_expressions)
      assert.ok(
        item.text &&
          item.zh_hint &&
          ["更专业", "更简洁", "更委婉"].includes(item.tone),
      );
  });
}

const coach = (userText, scenarioId = "standup") =>
  post("coach", { userText, scenarioId, history: [] });

test("modal corrections preserve positive and negative meaning", async () => {
  for (const modal of ["can not", "cannot", "can't", "can’t", "can"]) {
    const data = await coach(
      `We ${modal} able to deliver next week.`,
      "pushback",
    );
    assert.equal(data.is_natural, false);
    const expected = modal === "can" ? "can" : "won't be able to";
    assert.equal(data.corrected_en, `We ${expected} deliver next week.`);
    assert.match(data.grammar_notes.join(" "), /can 和 be able to 不能连用/);
    if (modal !== "can")
      for (const item of data.better_expressions)
        assert.match(item.text, /n't/);
  }
});

test("only original casing and punctuation trigger writing advice", async () => {
  for (const text of [
    "Because we are busy, so we need more time.",
    "According to my opinion, we should wait.",
    "Can we discuss about the scope?",
  ]) {
    assert.doesNotMatch((await coach(text)).grammar_notes.join(" "), /书写/);
  }
  for (const text of ["we need time.", "Today i agree.", "I agree"]) {
    assert.match((await coach(text)).grammar_notes.join(" "), /书写/);
  }
});

test("past-tense changes share one note", async () => {
  const data = await coach(
    "Yesterday I go to client office and discuss about the delay, I very sorry.",
  );
  const notes = data.grammar_notes.filter((note) => note.includes("过去"));
  assert.equal(notes.length, 1);
  assert.match(notes[0], /go → went、discuss → discussed/);
});

test("natural standups keep project details in every rewrite", async () => {
  for (const task of ["login refactor", "dashboard redesign"]) {
    const text = `Yesterday I finished the ${task} and today I'll start the payment integration. No blockers so far.`;
    const data = await coach(text);
    assert.equal(data.corrected_en, text);
    assert.equal(data.is_natural, true);
    assert.match(data.grammar_notes[0], /语法准确/);
    assert.deepEqual(
      data.better_expressions.map((item) => item.tone),
      ["更专业", "更简洁", "更委婉"],
    );
    for (const item of data.better_expressions) {
      assert.ok(
        item.text.includes(task) && item.text.includes("payment integration"),
      );
      assert.doesNotMatch(item.text, /Quick update|appreciate your thoughts/);
    }
  }
});

test("natural alternatives retain the topic across workplace scenarios", async () => {
  for (const [scenario, text, topic] of [
    ["pushback", "Could we move the deadline to Thursday?", "Thursday"],
    [
      "interview",
      "I'm a software engineer with five years of experience.",
      "software engineer",
    ],
    ["client-followup", "Could you please review the proposal?", "proposal"],
    ["free-talk", "I look forward to meeting you.", "meeting you"],
  ]) {
    const data = await coach(text, scenario);
    assert.equal(data.is_natural, true, text);
    for (const item of data.better_expressions) {
      assert.ok(item.text.includes(topic));
      assert.notEqual(item.text, text);
    }
  }
});
