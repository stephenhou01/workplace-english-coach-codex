import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

const baseURL = "http://127.0.0.1:" + process.env.TEST_PORT;
const key = "wec.progress.v31";
const id = "chloe";
const corrected =
  "Yesterday I went to the client's office and discussed the delay. I'm very sorry.";
let browser;
before(async () => {
  mkdirSync("test-results", { recursive: true });
  const executablePath =
    process.env.CHROMIUM_PATH ||
    [
      chromium.executablePath(),
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
    ].find(existsSync);
  browser = await chromium.launch(
    executablePath ? { executablePath } : { channel: "chrome" },
  );
});
after(() => browser?.close());

async function pageFor(t, width = 390, height = 664) {
  const p = await browser.newPage({ baseURL, viewport: { width, height } });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error" || /hydrat/i.test(m.text())) errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  await p.addInitScript(() => {
    window.spoken = [];
    speechSynthesis.speak = (line) => {
      window.spoken.push([line.text, line.pitch, line.rate]);
      line.onend();
    };
    window.SpeechRecognition = class {
      start() {
        this.onresult({ results: [[{ transcript: window.transcript }]] });
      }
      stop() {
        this.onend();
      }
      abort() {}
    };
  });
  return p;
}
const btn = (p, name) => p.getByRole("button", { name, exact: true });
const read = (p) => p.evaluate((key) => JSON.parse(localStorage[key]), key);
async function seed(p, xp = 0) {
  await p.goto("/");
  await p.evaluate(
    ({ key, id, xp }) => {
      const d = new Date();
      localStorage[key] = JSON.stringify({
        v: 31,
        playerName: "Alex",
        avatarId: "male-1",
        adult: true,
        focusMode: false,
        practiceDays: [],
        characters: {
          [id]: {
            xp,
            today: {
              date: [
                d.getFullYear(),
                String(d.getMonth() + 1).padStart(2, "0"),
                String(d.getDate()).padStart(2, "0"),
              ].join("-"),
              gained: xp,
            },
            celebratedLevel: xp >= 30 ? 2 : 1,
            turns: [],
          },
        },
      });
    },
    { key, id, xp },
  );
  await p.goto("/?with=chloe");
  await p.waitForSelector(".stage");
}
async function layout(p) {
  const failures = await p.evaluate(() => {
    const issues = [];
    if (
      document.documentElement.scrollWidth > innerWidth ||
      document.body.scrollWidth > innerWidth
    )
      issues.push("overflow");
    for (const b of document.querySelectorAll("button")) {
      if (!b.getClientRects().length) continue;
      const { width, height } = b.getBoundingClientRect();
      if (b.closest(".chips") ? height !== 40 : width < 44 || height < 44)
        issues.push([b.className, width, height]);
    }
    return issues;
  });
  assert.deepEqual(failures, []);
}
async function voice(p, text) {
  await p.evaluate((s) => (window.transcript = s), text);
  await p.locator(".record").click();
  await p.waitForSelector(".live");
  await p.locator(".record").click();
  await p.waitForSelector("article:last-child .reply");
}
async function focused(p) {
  await p.waitForSelector(".plain,.scenes");
  assert.equal(
    await p
      .locator(
        ".profile,.portrait,.stage,.bond,.reaction,.frames,.rank,[data-mood],img[src*=characters],img[src*=avatars],.playerForm",
      )
      .count(),
    0,
  );
  assert.doesNotMatch(
    await p.locator("body").innerText(),
    /好感度|Lv\.|互动|♥/,
  );
  await layout(p);
}

for (const [width, height] of [
  [390, 844],
  [390, 664],
  [360, 640],
  [1280, 800],
])
  test(
    width +
      "x" +
      height +
      " lobby, feedback, repeat, level, privacy and history",
    async (t) => {
      const p = await pageFor(t, width, height);
      const mobile = width < 800;
      const shot = async (name) => {
        await layout(p);
        if (width !== 360)
          await p.screenshot({
            path: "test-results/" + width + "x" + height + "-" + name + ".png",
          });
      };
      await p.goto("/");
      await p.waitForSelector(".profile:visible image");
      await p.waitForSelector(".lobby b");
      await p.waitForTimeout(480);
      const avatars = p.locator(
        mobile ? ".avatars button" : ".desktopAction img",
      );
      assert.equal(await avatars.count(), 5);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight,
        ),
        true,
      );
      for (const selector of [
        ".profile:visible .frames",
        ".hook:visible",
        ".guide:visible",
        ...(mobile ? [".avatars button", ".primary"] : [".desktopAction"]),
      ]) {
        const items = p.locator(selector);
        assert.ok(await items.count());
        for (const el of await items.all()) {
          const box = await el.boundingBox();
          assert.ok(
            box.y >= 0 &&
              (selector.includes("frames") || box.y + box.height <= height) &&
              box.x >= 0 &&
              box.x + box.width <= width,
            selector,
          );
          if (selector === ".avatars button")
            assert.ok(box.height >= 56 && box.width >= 56);
        }
      }
      await shot("lobby");
      if (mobile) {
        await avatars.nth(1).click();
        await p.locator(".lobby .primary").click();
      } else await p.locator(".profile").nth(1).click();
      await layout(p);
      await btn(p, "我已满 18 岁，开始").click();
      await shot("profile");
      await btn(p, "保存档案").click();
      await p.waitForURL("**/?with=chloe");
      await p.waitForSelector('[data-mood="normal"] image');
      await p.waitForSelector(".chips button");
      assert.match(await p.locator("header").innerText(), /AI 角色/);
      const box = async (s) => p.locator(s).boundingBox();
      if (mobile) {
        assert.ok((await box(".messages")).height >= height * 0.55);
        const stage = (await box(".stage")).height;
        assert.ok(stage >= 112 && stage <= 176);
      } else assert.equal((await box(".stage")).width, 360);
      await shot("opening");
      const start = Date.now();
      await p.locator(".chips button").first().click();
      await p.waitForSelector("article .reply");
      assert.ok(Date.now() - start <= 1500);
      await p.waitForSelector("[data-mood=happy]");
      assert.equal(await p.locator(".correction>p").innerText(), corrected);
      assert.ok((await p.locator("mark").count()) > 0);
      if (mobile)
        assert.ok(
          (await box(".correction")).height <= (width === 390 ? 124 : 144),
        );
      const chat = await box(".messages");
      for (const s of [".mine", ".correction", "article .reply"]) {
        const b = await box(s);
        assert.ok(b.y >= chat.y && b.y + b.height <= chat.y + chat.height, s);
      }
      await shot("collapsed");
      await p.waitForSelector("[data-mood=normal]");
      assert.deepEqual(await p.evaluate(() => window.spoken), []);
      await btn(p, "看讲解").click();
      await p.waitForSelector(".details");
      await p.waitForTimeout(100);
      await shot("expanded");
      await p.locator(".correction>.actions .speak").click();
      assert.deepEqual(await p.evaluate(() => window.spoken), [
        [corrected, 1, 1],
      ]);
      await btn(p, "收起").click();
      assert.equal(await p.locator(".details").count(), 0);
      await btn(p, "跟着说一遍").click();
      assert.equal(await p.locator(".target p").innerText(), corrected);
      assert.equal(await p.locator(".live").count(), 0);
      const req = p.waitForRequest("**/api/coach");
      await voice(p, corrected);
      assert.equal((await req).postDataJSON().practiceTarget, corrected);
      await p.waitForSelector("[data-mood=wink]");
      const state = (await read(p)).characters[id];
      assert.equal(state.xp, 16);
      assert.ok(
        state.turns[1].feedback.affinity_reasons.some(
          (r) => r.code === "practice" && r.points === 3,
        ),
      );
      await shot("wink");
      await p.waitForSelector("[data-mood=normal]");
      await voice(
        p,
        "I understand this delay affects your launch, so I'll send a revised timeline by Friday.",
      );
      await voice(p, "I'll send the revised timeline by Friday.");
      assert.match(await p.locator(".levelup").innerText(), /Lv.2/);
      await shot("level2");
      await btn(p, "开启专注模式").click();
      await focused(p);
      await shot("focus");
      await p.goBack();
      await focused(p);
      await btn(p, "关闭专注模式").click();
      await p.waitForSelector(".profiles");
      await p.goto("/?with=unknown");
      await p.waitForSelector(".profiles");
      await layout(p);
    },
  );

test("failure retry, reload, daily cap, restart and damaged storage", async (t) => {
  const p = await pageFor(t);
  await seed(p, 55);
  await p.route("**/api/coach", (r) => r.fulfill({ json: {} }), { times: 1 });
  await p.locator(".chips button").first().click();
  await btn(p, "重发").click();
  await p.waitForSelector("article .reply");
  await p.reload();
  await p.waitForSelector("article .reply");
  const c = (await read(p)).characters[id];
  assert.equal(c.xp, 59);
  assert.equal(c.turns.length, 1);
  await btn(p, "文字输入").click();
  for (const line of [
    "I'm sorry for make you wait.",
    "I appreciate your time.",
  ]) {
    await p.locator("input").fill(line);
    await btn(p, "发送").click();
    await p.waitForSelector("article:last-child .reply");
    assert.equal((await read(p)).characters[id].xp, 60);
  }
  assert.deepEqual(
    (await read(p)).characters[id].turns.map((t) => t.appliedAffinity),
    [4, 1, 0],
  );
  await btn(p, "更多").click();
  await btn(p, "重新开始对话").click();
  await p.waitForSelector(".chips");
  assert.equal((await read(p)).characters[id].xp, 60);
  await p.evaluate((k) => (localStorage[k] = "{"), key);
  await p.goto("/");
  await p.waitForSelector(".profiles");
});

test("delayed response applied to original partner only", async (t) => {
  const p = await pageFor(t);
  await seed(p);
  let release;
  const gate = new Promise((resolve) => (release = resolve));
  await p.route("**/api/coach", async (r) => {
    await gate;
    await r.continue();
  });
  const sent = p.waitForRequest("**/api/coach");
  await p.locator(".chips button").first().click();
  await sent;
  await btn(p, "返回大厅").click();
  await p.locator(".avatars button").last().click();
  await p.locator(".lobby .primary").click();
  await p.waitForSelector("[data-mood=normal]");
  const before = await p.locator(".reaction").innerText();
  release();
  await p.waitForFunction(
    ({ key, id }) => JSON.parse(localStorage[key]).characters[id].xp === 4,
    { key, id },
  );
  await p.waitForTimeout(500);
  assert.equal((await read(p)).characters.mia, undefined);
  assert.equal(await p.locator(".reaction").innerText(), before);
  assert.equal(
    await p.locator(".portrait").getAttribute("data-mood"),
    "normal",
  );
});
test("minor lock on every screen including direct links, menu and data reset", async (t) => {
  const p = await pageFor(t);
  await p.goto("/");
  await p.locator(".lobby .primary").click();
  await btn(p, "未满 18 岁，进入专注模式").click();
  await focused(p);
  await p.locator(".chips button").first().click();
  await p.waitForSelector("article .reply");
  assert.equal((await read(p)).characters.vivian.xp, 0);
  await focused(p);
  await p.reload();
  await focused(p);
  await p.goto("/?with=mia&adult=true&focusMode=false");
  await focused(p);
  await btn(p, "更多").click();
  assert.ok(await btn(p, "专注模式已锁定").isDisabled());
  p.on("dialog", (d) => d.accept());
  await btn(p, "清除本机数据").click();
  await p.waitForSelector(".scenes");
  assert.equal(await p.locator(".scenes button").count(), 5);
  await focused(p);
  await p.reload();
  await focused(p);
  assert.equal((await read(p)).adult, false);
});
test("reduced motion, local tap cycle and 2-hour break", async (t) => {
  const p = await pageFor(t);
  await p.clock.install();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await seed(p);
  await p.clock.fastForward(1000);
  assert.equal(
    await p.evaluate(() =>
      document
        .getAnimations()
        .some((a) => a.effect.getTiming().iterations === Infinity),
    ),
    false,
  );
  const lines = new Set();
  for (let i = 0; i < 3; i++) {
    await p.locator(".portrait").click();
    lines.add(await p.locator(".reaction").innerText());
    await p.clock.fastForward(900);
  }
  assert.equal(lines.size, 3);
  assert.equal((await read(p)).characters[id].xp, 0);
  await p.clock.fastForward(7200000);
  await btn(p, "先休息").click();
  await p.waitForSelector(".lobby");
});
test("undecodable portraits use silhouettes and chat still works", async (t) => {
  const p = await pageFor(t);
  await p.route("**/characters/*.webp", (r) =>
    r.fulfill({ contentType: "image/webp", body: "invalid" }),
  );
  await seed(p);
  await p.waitForSelector(".portrait .silhouette");
  await p.locator(".chips button").first().click();
  await p.waitForSelector("article .reply");
  await p.waitForSelector(".portrait .silhouette");
  await layout(p);
});

test("typed practice miss, compact viewport and subsequent moods", async (t) => {
  const p = await pageFor(t);
  await seed(p);
  await p.locator(".chips button").first().click();
  await p.waitForSelector("article .reply");
  await btn(p, "跟着说一遍").click();
  await btn(p, "文字输入").click();
  assert.equal(await p.locator("input").inputValue(), "");
  await p.setViewportSize({ width: 390, height: 430 });
  await p.waitForSelector("header img");
  assert.equal(await p.locator(".stage").count(), 0);
  const input = await p.locator("input").boundingBox();
  assert.ok(input.y + input.height <= 430);
  await p.setViewportSize({ width: 390, height: 664 });
  await p.waitForSelector(".stage");
  await p.locator("input").fill("I'll send the revised timeline by Friday.");
  await btn(p, "发送").click();
  await p.waitForSelector(".miss");
  await p.waitForSelector("[data-mood=wink]");
  await p.waitForSelector("[data-mood=normal]");
  await btn(p, "再试一次").click();
  await btn(p, "取消").click();
  await p.locator("input").fill("I'll send the revised timeline by Friday.");
  await btn(p, "发送").click();
  await p.waitForSelector("[data-mood=teasing]");
  await p.waitForSelector("[data-mood=normal]");
  assert.equal((await read(p)).characters[id].turns.at(-1).appliedAffinity, 0);
  await layout(p);
});

test("adult menu focus keeps lessons, suppresses points and restores the current greeting", async (t) => {
  const p = await pageFor(t);
  await seed(p, 35);
  const greeting = await p.locator(".reply .bubble").innerText();
  await btn(p, "更多").click();
  await p.locator("dialog").getByText("开启专注模式").click();
  await focused(p);
  assert.notEqual(await p.locator(".reply .bubble").innerText(), greeting);
  await p.locator(".chips button").first().click();
  await p.waitForSelector("article .reply");
  await focused(p);
  assert.equal((await read(p)).characters[id].xp, 35);
  await btn(p, "关闭专注模式").click();
  await p.waitForSelector(".stage");
  assert.equal(await p.locator(".levelup").count(), 0);
  assert.equal(await p.locator(".reply .bubble").first().innerText(), greeting);
  await p.reload();
  await p.waitForSelector("article .reply");
  assert.equal(await p.locator(".reply .bubble").first().innerText(), greeting);
});

test("profile validation and persistence across both standup partners", async (t) => {
  const p = await pageFor(t);
  await p.goto("/?with=harper");
  await btn(p, "我已满 18 岁，开始").click();
  const name = p.getByLabel("昵称");
  await name.fill("http://x");
  assert.ok(await btn(p, "保存档案").isDisabled());
  await name.fill(" Stephen ");
  await btn(p, "运动健康").click();
  await btn(p, "保存档案").click();
  await p.waitForSelector(".stage");
  assert.match(await p.locator(".reply").innerText(), /Hi, Stephen/);
  await p.locator(".chips button").first().click();
  await p.waitForSelector("article .reply");
  assert.match(await p.locator("article .reply").innerText(), /Stephen/);
  await btn(p, "更多").click();
  await btn(p, "编辑我的档案").click();
  await name.fill("小李");
  await btn(p, "清爽阳光").click();
  await btn(p, "保存档案").click();
  await p.reload();
  await p.waitForSelector('.mine img[src="/avatars/male-2.webp"]');
  assert.match(await p.locator("article .reply").innerText(), /Stephen/);
  await p.goto("/?with=vivian");
  await p.waitForSelector(".stage");
  assert.match(await p.locator(".reply").innerText(), /on time, 小李/);
  assert.equal(await p.locator("article").count(), 0);
  const state = await read(p);
  assert.equal(state.characters.harper.xp, 2);
  assert.equal(state.characters.vivian, undefined);
});

test("legacy standup progress migrates once on page load", async (t) => {
  const p = await pageFor(t);
  await p.goto("/");
  await p.waitForSelector(".profiles");
  await p.evaluate(() =>
    localStorage.setItem(
      "wec.progress.v3",
      JSON.stringify({
        v: 3,
        adult: true,
        focusMode: false,
        last: "standup",
        practiceDays: [],
        characters: {
          standup: {
            xp: 41,
            today: { date: "2026-04-01", gained: 10 },
            celebratedLevel: 2,
            turns: [],
          },
        },
      }),
    ),
  );
  await p.reload();
  await btn(p, "编辑我的档案").waitFor();
  const state = await read(p);
  assert.equal(state.characters.vivian.xp, 41);
  assert.equal(state.characters.harper, undefined);
  assert.deepEqual([state.playerName, state.avatarId], ["Alex", "male-1"]);
  assert.equal(
    await p.evaluate(() => localStorage.getItem("wec.progress.v3")),
    null,
  );
});
