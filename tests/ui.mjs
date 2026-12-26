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

async function pageFor(t, width, height) {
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
    const messages = document.querySelector(".messages");
    if (
      messages &&
      innerWidth < 800 &&
      messages.clientHeight < innerHeight * 0.55
    )
      issues.push("chat too short");
    for (const b of document.querySelectorAll("button")) {
      if (!b.getClientRects().length) continue;
      const { width, height } = b.getBoundingClientRect();
      const minimum = b.matches(
        ".profile,.plainPartner,.playerForm fieldset button",
      )
        ? 56
        : 44;
      if (
        b.closest(".chips")
          ? height !== 40
          : width < minimum || height < minimum
      )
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
  await p.waitForSelector(".plain,.lobby,.gallery");
  assert.equal(
    await p
      .locator(
        ".profile,.portrait,.stage,.bond,.reaction,.frames,.rank,.playerBadge,.guide,.float,.levelup,[data-mood],img[src*=characters],img[src*=avatars],.playerForm",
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
]) {
  const size = width + "x" + height;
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
      await p.waitForSelector(".chooser b");
      await p.waitForFunction(() =>
        Array.from(document.images).every(
          (img) => img.complete && img.naturalWidth,
        ),
      );
      const scenes = p.locator(".scenes button");
      const titles = [
        "站会同步",
        "客户需求跟进",
        "委婉申请延期",
        "面试自我介绍",
        "职场自由聊",
      ];
      const groups = [
        ["Vivian", "Harper", "Quinn", "Nora"],
        ["Chloe", "Ivy", "Luna", "Rita"],
        ["Sophia", "Renee", "Blair", "Daisy"],
        ["Elena", "Victoria", "June", "Mira"],
        ["Mia", "Claire", "Yuki", "Stella"],
      ];
      assert.equal(await scenes.count(), 5);
      for (const el of [
        ...(await scenes.all()),
        btn(p, "编辑我的档案"),
        p.locator(".browse"),
      ]) {
        const box = await el.boundingBox();
        assert.ok(box && box.y >= 0 && box.y + box.height <= height);
      }
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollHeight <= innerHeight,
        ),
      );
      if (!mobile) await p.waitForSelector(".profile image");
      await shot("scenarios");
      for (const [i, title] of titles.entries()) {
        assert.match(await scenes.nth(i).innerText(), new RegExp(title));
        assert.ok((await scenes.nth(i).boundingBox()).height >= 64);
        await scenes.nth(i).click();
        await p.waitForSelector(".lobby[data-partners=true] .partners");
        assert.deepEqual(
          await p.locator(".partnerName strong").allTextContents(),
          groups[i],
        );
        assert.equal(await p.locator(".profile .guide").count(), 4);
        await p.waitForFunction(
          () => document.querySelectorAll(".profile image").length === 8,
        );
        await layout(p);
        if (!i) await shot("standup");
        await p.goBack();
        await p.waitForSelector(".lobby[data-partners=false]");
      }
      await p.locator(".browse").click();
      assert.deepEqual(
        await p.locator(".gallery section button").allTextContents(),
        groups.flat(),
      );
      assert.deepEqual(
        await p.locator(".gallery h2").allTextContents(),
        titles,
      );
      await p.waitForFunction(() =>
        Array.from(document.images).every(
          (img) => img.complete && img.naturalWidth,
        ),
      );
      await shot("gallery");
      await btn(p, "返回场景").click();
      await scenes.nth(1).click();
      await p.locator(".profile").filter({ hasText: "Chloe" }).click();
      await layout(p);
      await btn(p, "我已满 18 岁，开始").click();
      await p.getByLabel("昵称").fill("Stephen");
      await btn(p, "清爽阳光").click();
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
      assert.match(await p.locator(".reply").innerText(), /Hi, Stephen/);
      const opening = await box(".reply"),
        area = await box(".messages");
      assert.ok(
        opening.y >= area.y &&
          opening.y + opening.height <= area.y + area.height,
      );
      assert.equal(await p.locator(".reply small").count(), 0);
      await shot("opening");
      await btn(p, "中文提示").click();
      assert.match(await p.locator(".reply small").innerText(), /十分钟/);
      await btn(p, "中文提示").click();
      assert.equal(await p.locator(".reply small").count(), 0);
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
      assert.equal(await p.locator("article .reply small").count(), 0);
      assert.equal(
        await p.locator(".mine img").getAttribute("src"),
        "/avatars/male-2.webp",
      );
      assert.equal(
        await p
          .locator(".mine .bubble")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgb(149, 236, 105)",
      );
      assert.ok((await box(".mine img")).x > (await box(".mine .bubble")).x);
      await shot("collapsed");
      await p.locator("article .translation").click();
      assert.ok(await p.locator("article .reply small").isVisible());
      await p.locator("article .translation").click();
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
      await layout(p);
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
      assert.equal(
        await p.locator("[data-mood=wink][data-highlight=true] .float").count(),
        8,
      );
      assert.equal(
        await p.locator(".portrait .frames").getAttribute("data-wink"),
        "true",
      );
      await shot("wink");
      await p.waitForSelector("[data-mood=normal]");
      await voice(
        p,
        "I understand this delay affects your launch, so I'll send a revised timeline by Friday.",
      );
      await voice(p, "I'll send the revised timeline by Friday.");
      assert.match(await p.locator(".levelup").innerText(), /Lv.2/);
      assert.match(
        await p.locator(".levelup").innerText(),
        /Stephen，升到熟络了/,
      );
      await shot("level2");
      await btn(p, "开启专注模式").click();
      await focused(p);
      await shot("focus");
      await p.goBack();
      await focused(p);
      await btn(p, "关闭专注模式").click();
      await p.waitForSelector(".profile");
      assert.match(await p.locator(".partners h2").innerText(), /客户需求跟进/);
      assert.deepEqual(
        await p.locator(".partnerName strong").allTextContents(),
        groups[1],
      );
      await p.goBack();
      await p.waitForSelector(".lobby[data-partners=false]");
      await p.locator(".browse").click();
      await btn(p, "Stella").click();
      await p.waitForURL("**/?with=stella");
      await p.goBack();
      await p.waitForSelector(".lobby[data-partners=true]");
      assert.deepEqual(
        await p.locator(".partnerName strong").allTextContents(),
        groups[4],
      );
      await p.goBack();
      await p.waitForSelector(".lobby[data-partners=false]");
      await p.goto("/?with=unknown");
      await p.waitForSelector(".lobby[data-partners=false]");
      assert.equal(await p.locator(".chat,dialog").count(), 0);
      await layout(p);
    },
  );

  test(
    size + " failure retry, reload, daily cap, restart and damaged storage",
    async (t) => {
      const p = await pageFor(t, width, height);
      await seed(p, 55);
      await p.route("**/api/coach", (r) => r.fulfill({ json: {} }), {
        times: 1,
      });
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
      await p.waitForSelector(".scenes");
    },
  );

  test(
    size + " delayed response applied to original partner only",
    async (t) => {
      const p = await pageFor(t, width, height);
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
      await p.locator(".profile").filter({ hasText: "Rita" }).click();
      await p.waitForSelector("[data-mood=normal]");
      const before = await p.locator(".reaction").innerText();
      release();
      await p.waitForFunction(
        ({ key, id }) => JSON.parse(localStorage[key]).characters[id].xp === 4,
        { key, id },
      );
      await p.waitForTimeout(500);
      assert.equal((await read(p)).characters.rita, undefined);
      assert.equal(await p.locator(".reaction").innerText(), before);
      assert.equal(
        await p.locator(".portrait").getAttribute("data-mood"),
        "normal",
      );
    },
  );
  test(
    size +
      " minor lock on every screen including direct links, menu and data reset",
    async (t) => {
      const p = await pageFor(t, width, height);
      await p.goto("/");
      await p.locator(".scenes button").first().click();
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
      await p.waitForSelector(".lobby[data-partners=true] .plainPartner");
      assert.equal(await p.locator(".plainPartner").count(), 4);
      await focused(p);
      await p.goBack();
      await p.waitForSelector(".scenes");
      assert.equal(await p.locator(".scenes button").count(), 5);
      await focused(p);
      await p.locator(".browse").click();
      await focused(p);
      await btn(p, "Harper").click();
      await p.waitForSelector(".plain");
      await focused(p);
      await p.reload();
      await focused(p);
      assert.equal((await read(p)).adult, false);
    },
  );
  test(
    size + " reduced motion, local tap cycle and 2-hour break",
    async (t) => {
      const p = await pageFor(t, width, height);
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
    },
  );
  test(
    size + " undecodable portraits use silhouettes and chat still works",
    async (t) => {
      const p = await pageFor(t, width, height);
      await p.route("**/characters/*.webp", (r) =>
        r.fulfill({ contentType: "image/webp", body: "invalid" }),
      );
      await seed(p);
      await p.waitForSelector(".portrait .silhouette");
      await p.locator(".chips button").first().click();
      await p.waitForSelector("article .reply");
      await p.waitForSelector(".portrait .silhouette");
      await layout(p);
    },
  );

  test(
    size + " typed practice miss, compact viewport and subsequent moods",
    async (t) => {
      const p = await pageFor(t, width, height);
      await seed(p);
      await p.locator(".chips button").first().click();
      await p.waitForSelector("article .reply");
      await btn(p, "跟着说一遍").click();
      await btn(p, "文字输入").click();
      assert.equal(await p.locator("input").inputValue(), "");
      await p.setViewportSize({ width, height: 430 });
      await p.waitForSelector("header img");
      assert.equal(await p.locator(".stage").count(), 0);
      const input = await p.locator("input").boundingBox();
      assert.ok(input.y + input.height <= 430);
      await p.setViewportSize({ width, height });
      await p.waitForSelector(".stage");
      await p
        .locator("input")
        .fill("I'll send the revised timeline by Friday.");
      await btn(p, "发送").click();
      await p.waitForSelector(".miss");
      await p.waitForSelector("[data-mood=wink]");
      await p.waitForSelector("[data-mood=normal]");
      await btn(p, "再试一次").click();
      await btn(p, "取消").click();
      await p
        .locator("input")
        .fill("I'll send the revised timeline by Friday.");
      await btn(p, "发送").click();
      await p.waitForSelector("[data-mood=teasing]");
      await p.waitForSelector("[data-mood=normal]");
      assert.equal(
        (await read(p)).characters[id].turns.at(-1).appliedAffinity,
        0,
      );
      await layout(p);
    },
  );

  test(
    size +
      " adult menu focus keeps lessons, suppresses points and restores the current greeting",
    async (t) => {
      const p = await pageFor(t, width, height);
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
      assert.equal(
        await p.locator(".reply .bubble").first().innerText(),
        greeting,
      );
      await p.reload();
      await p.waitForSelector("article .reply");
      assert.equal(
        await p.locator(".reply .bubble").first().innerText(),
        greeting,
      );
    },
  );

  test(
    size + " profile validation and persistence across both standup partners",
    async (t) => {
      const p = await pageFor(t, width, height);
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
      await p.waitForSelector('.mine img[src="/avatars/male-2.webp"]');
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
    },
  );

  test(
    size + " legacy standup progress migrates once on page load",
    async (t) => {
      const p = await pageFor(t, width, height);
      await p.goto("/");
      await p.waitForSelector(".scenes");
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
      await p.locator(".scenes button").first().click();
      assert.match(await p.locator(".profile").nth(0).innerText(), /熟络 · 41/);
      assert.match(await p.locator(".profile").nth(1).innerText(), /初识 · 0/);
      assert.equal(state.characters.vivian.xp, 41);
      assert.equal(state.characters.harper, undefined);
      assert.deepEqual([state.playerName, state.avatarId], ["Alex", "male-1"]);
      assert.equal(
        await p.evaluate(() => localStorage.getItem("wec.progress.v3")),
        null,
      );
    },
  );
}
