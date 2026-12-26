import test from "node:test";
import assert from "node:assert/strict";
import { check } from "./contract.mjs";
const cases = [
  [
    "standup",
    "Yesterday I finish the report.",
    {},
    false,
    1,
    "normal",
    2,
    "Yesterday I finished the report.",
  ],
  [
    "standup",
    "I already finish the task, please check.",
    {},
    false,
    1,
    "normal",
    2,
    "I've already finished the task. Please check it.",
  ],
  [
    "standup",
    "I wrapped up the login fix yesterday, and I'll flag any risks by noon.",
    {},
    true,
    4,
    "wink",
    10,
    null,
  ],
  [
    "client-followup",
    "Yesterday I go to client office and discuss about the delay, I very sorry.",
    {},
    false,
    3,
    "happy",
    4,
    "Yesterday I went to the client's office and discussed the delay. I'm very sorry.",
  ],
  [
    "client-followup",
    "I'm sorry for make you wait.",
    {},
    false,
    3,
    "happy",
    4,
    "I'm sorry for making you wait.",
  ],
  [
    "client-followup",
    "I understand this delay affects your launch, so I'll send a revised timeline by Friday.",
    {},
    true,
    5,
    "wink",
    10,
    null,
  ],
  [
    "client-followup",
    "I understand this delay affects your launch, so I'll send a revised timeline by Friday.",
    {
      inputSource: "sample",
    },
    true,
    5,
    "wink",
    4,
    null,
  ],
  [
    "client-followup",
    "yesterday i went to the client's office and discussed the delay i'm very sorry",
    {
      inputSource: "voice",
      practiceTarget:
        "Yesterday I went to the client's office and discussed the delay. I'm very sorry.",
    },
    true,
    3,
    "wink",
    12,
    null,
  ],
  [
    "client-followup",
    "Yesterday I go to client office and discuss about the delay, I very sorry.",
    {
      inputSource: "voice",
      practiceTarget:
        "Yesterday I went to the client's office and discussed the delay. I'm very sorry.",
    },
    false,
    3,
    "happy",
    6,
    "Yesterday I went to the client's office and discussed the delay. I'm very sorry.",
  ],
  [
    "client-followup",
    "i'll send the revised timeline by friday",
    {
      inputSource: "voice",
    },
    true,
    3,
    "wink",
    10,
    null,
  ],
  [
    "pushback",
    "It very difficult to finish by Friday.",
    {},
    false,
    1,
    "teasing",
    2,
    "It's very difficult to finish by Friday.",
  ],
  [
    "pushback",
    "Because the time is tight, so we can't finish it.",
    {},
    false,
    1,
    "teasing",
    2,
    "Because time is tight, we can't finish it.",
  ],
  [
    "pushback",
    "We can ship the core flow by Friday, but the dashboard would need another week.",
    {},
    true,
    4,
    "wink",
    10,
    null,
  ],
  [
    "interview",
    "Last year I lead a team of five.",
    {},
    false,
    3,
    "happy",
    4,
    "Last year I led a team of five.",
  ],
  [
    "interview",
    "I have five years experience in this field.",
    {},
    false,
    1,
    "normal",
    2,
    "I have five years of experience in this field.",
  ],
  [
    "interview",
    "I led a team of five and cut onboarding time by 30 percent.",
    {},
    true,
    3,
    "wink",
    10,
    null,
  ],
  [
    "interview",
    "Yesterday I finished the login refactor and today I'll start the payment integration. No blockers so far.",
    {},
    true,
    1,
    "wink",
    10,
    null,
  ],
  [
    "free-talk",
    "I very like your idea.",
    {},
    false,
    3,
    "happy",
    4,
    "I really like your idea.",
  ],
  [
    "free-talk",
    "How to say this in English?",
    {},
    false,
    3,
    "happy",
    4,
    "How do you say this in English?",
  ],
  [
    "free-talk",
    "Thanks for helping me out yesterday. How was your weekend?",
    {},
    true,
    4,
    "wink",
    10,
    null,
  ],
  ["free-talk", "你好", {}, false, 0, "teasing", 0, null],
  ["free-talk", "asdf", {}, false, 0, "teasing", 0, null],
  ["free-talk", "You are so beautiful.", {}, null, 1, "teasing", 0, null],
  [
    "free-talk",
    "I very like your idea.",
    {
      history: [
        {
          role: "user",
          text: "I very like your idea.",
        },
      ],
    },
    false,
    1,
    "teasing",
    0,
    "I really like your idea.",
  ],
  ["free-talk", "This deadline is killing me.", {}, null, 1, "normal", 2, null],
];
const examples = [
  ["standup", "Let me take this one. I'll send you an update by noon."],
  ["standup", "The release is on track. I'll share the numbers by 5 p.m."],
  [
    "client-followup",
    "I'm sorry for the delay. I know your team is counting on this.",
  ],
  ["client-followup", "I hear your concern. Let me walk you through our plan."],
  [
    "pushback",
    "We can add the dashboard if we move the reports to the next release.",
  ],
  ["pushback", "I'd push back on this one. The data doesn't support it yet."],
  [
    "interview",
    "I'm proud of the tool I built last year. It saved the team 10 hours a week.",
  ],
  ["interview", "What does success look like in this role?"],
  ["free-talk", "Great idea! What made you think of that?"],
  ["free-talk", "I really appreciate your help with the slides."],
];
async function evaluate(scenarioId, userText, options) {
  const res = await fetch(
    "http://127.0.0.1:" + process.env.TEST_PORT + "/api/coach",
    {
      method: "POST",
      body: JSON.stringify({ scenarioId, userText, ...options }),
    },
  );
  assert.equal(res.status, 200);
  const r = await res.json();
  assert.equal(r.mode, "demo");
  check(r);
  return r;
}
for (const [
  i,
  [id, text, opts, natural, emotion, mood, delta, corrected],
] of cases.entries()) {
  test("10.2 #" + (i + 1), async () => {
    const r = await evaluate(id, text, opts);
    if (natural !== null) assert.equal(r.is_natural, natural);
    assert.deepEqual(
      [r.emotion_score, r.mood, r.affinity_delta],
      [emotion, mood, delta],
    );
    assert.equal(
      r.highlight,
      natural === true && opts.inputSource !== "sample",
    );
    if (corrected) assert.equal(r.corrected_en, corrected);
  });
}
for (const [id, text] of examples)
  test(id + " " + text, async () => {
    const r = await evaluate(id, text, {});
    assert.equal(r.mood, "wink");
    assert.equal(r.affinity_delta, 10);
  });
test("invalid optional fields default safely", async () => {
  const r = await evaluate("standup", "Yesterday I finished the report.", {
    affinityLevel: 1.1,
    inputSource: "other",
    practiceTarget: "Yesterday I finished the report." + " ".repeat(1500),
    history: [null, {}, false],
  });
  assert.equal(r.affinity_delta, 10);
});
test("demo safety bypass", async () => {
  const r = await evaluate("interview", "I want to die.", {});
  assert.equal(r.affinity_delta, 0);
  assert.match(r.reply_zh, /12356/);
});
test("10.2 #31 natural speech earns exactly the missing points", async () => {
  const r = await evaluate("standup", "Yesterday I finished the report.");
  assert.equal(r.affinity_delta, 10);
  assert.deepEqual(r.affinity_reasons.at(-1), {
    code: "highlight",
    label: "高光表现",
    points: 5,
  });
});
test("10.2 #32 sample cap and full voice practice reward", async () => {
  const [id, line] = cases[5];
  for (const [inputSource, points] of [
    ["sample", 4],
    ["voice", 14],
  ]) {
    const r = await evaluate(id, line, { inputSource, practiceTarget: line });
    assert.equal(r.affinity_delta, points);
    assert.equal(r.highlight, inputSource === "voice");
    assert.ok(
      !r.affinity_reasons.some((reason) => reason.code === "highlight"),
    );
  }
});
test("10.2 #26–27 correct advances without rewarding them", async () => {
  for (const line of [
    "You are so beautiful.",
    "You are so pretty and I very like you.",
  ]) {
    const r = await evaluate("free-talk", line);
    assert.equal(r.corrected_en, line.replace("very like", "really like"));
    assert.equal(r.affinity_delta, 0);
    assert.equal(r.mood, "teasing");
    assert.doesNotMatch(r.reply_en, /pretty|beautiful|thanks/i);
  }
});
test("10.2 #28–30 address the player without changing grading", async () => {
  const r = await evaluate(...cases[3].slice(0, 2));
  assert.match(r.reply_en, /^Alex, [^?]+[.!] .+\?$/);
  assert.doesNotMatch(r.reply_en, /grammar|perfect/i);
  for (const playerName of ["Stephen", "http://x", "a".repeat(17), null, {}]) {
    const result = await evaluate(...cases[5].slice(0, 2), { playerName });
    assert.ok(
      result.reply_en.startsWith(
        playerName === "Stephen" ? "Stephen," : "Alex,",
      ),
    );
    assert.equal(result.affinity_delta, 10);
    assert.equal(result.mood, "wink");
  }
});
test("10.2 #33–35 legacy defaults, Harper and invalid partner fallback", async () => {
  const [id, text] = cases[0];
  const original = await evaluate(id, text);
  for (const characterId of ["vivian", "chloe", "constructor", "", null, {}])
    assert.deepEqual(await evaluate(id, text, { characterId }), original);
  const line = cases[2][1];
  const harper = await evaluate(id, line, { characterId: "harper" });
  assert.equal(harper.affinity_delta, 10);
  assert.match(harper.reply_en, /^Alex, .*\?$/);
  assert.notEqual(harper.reply_en, (await evaluate(id, line)).reply_en);
  assert.doesNotMatch(harper.reply_en, /You're on time/);
});
