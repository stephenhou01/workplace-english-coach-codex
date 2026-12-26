import "./compile-lib.mjs";
const { portraitFrame, characters } =
  await import("../test-results/lib/characters.js");
import assert from "node:assert/strict";
import { mkdir, stat } from "node:fs/promises";
import sharp from "sharp";

const names = Object.keys(characters);
assert.equal(names.length, 20);
const players = Array.from({ length: 5 }, (_, i) => "male-" + (i + 1));
const width = 900,
  height = 1350;
const portraits = [],
  avatars = [];

async function inspect(name, pose, column, player = false) {
  const file = player
    ? `public/avatars/${name}.webp`
    : `public/characters/${name}-${pose}.webp`;
  const avatar = pose === "avatar";
  const bytes = (await stat(file)).size;
  assert.ok(bytes <= (avatar ? 20 : 320) * 1024, `${file} exceeds size limit`);
  const image = sharp(file, { failOn: "warning" });
  const meta = await image.metadata();
  assert.deepEqual(
    [meta.format, meta.width, meta.height],
    ["webp", avatar ? 160 : width, avatar ? 160 : height],
    file,
  );

  const frame = avatar ? null : portraitFrame(name, pose);
  const layer = image.clone();
  if (frame) {
    assert.ok(
      frame.width >= width * 0.98 && frame.width * 3 === frame.height * 2,
      "Excessive or distorted crop",
    );
    layer.extract(frame);
  }
  if (avatar) {
    const input = await image.png().toBuffer();
    if (player) avatars.push({ input, left: 160 * column, top: 0 });
    return;
  }
  if (pose === "normal") {
    const input = await layer.clone().resize(300).png().toBuffer();
    portraits.push({ input, left: 300 * column, top: 0 });
  }
  const pixels = (source) =>
    source.removeAlpha().greyscale().blur(3).raw().toBuffer();
  const raw = await pixels(image);
  const displayed =
    frame.width === width ? raw : await pixels(layer.resize(width, height));
  return { raw, displayed };
}

// Compare luminance gradients outside the face so the wink itself does not count as motion.
function edges(pixels) {
  const result = new Float32Array(pixels.length);
  for (let i = width * 4; i < pixels.length - width * 4; i++)
    result[i] = Math.hypot(
      pixels[i + 4] - pixels[i - 4],
      pixels[i + 4 * width] - pixels[i - 4 * width],
    );
  return result;
}
function alignment(normal, wink) {
  const a = edges(normal),
    b = edges(wink);
  const samples = [];
  for (let y = 48; y < height - 48; y += 6)
    for (let x = 48; x < width - 48; x += 6) {
      if (y > 200 && y < 590 && x > 240 && x < 660) continue;
      samples.push(y * width + x);
    }
  function correlation(dx, dy) {
    let aa = 0,
      bb = 0,
      ab = 0;
    const offset = dx + width * dy;
    for (const i of samples) {
      const u = a[i],
        v = b[i + offset];
      aa += u * u;
      bb += v * v;
      ab += u * v;
    }
    return ab / Math.sqrt(aa * bb);
  }
  let best = { dx: 0, dy: 0, score: 0 };
  function search(cx, cy, radius, step) {
    for (let dx = cx - radius; dx <= cx + radius; dx += step)
      for (let dy = cy - radius; dy <= cy + radius; dy += step) {
        const score = correlation(dx, dy);
        if (score > best.score) best = { dx, dy, score };
      }
  }
  search(0, 0, 36, 3);
  search(best.dx, best.dy, 2, 1);
  return { ...best, zero: correlation(0, 0) };
}
await mkdir("test-results", { recursive: true });
for (const [column, name] of names.entries()) {
  const [normal, wink] = await Promise.all(
    ["normal", "wink", "avatar"].map((pose) => inspect(name, pose, column)),
  );
  const raw = alignment(normal.raw, wink.raw);
  const { dx, dy, score, zero } =
    normal.raw === normal.displayed && wink.raw === wink.displayed
      ? raw
      : alignment(normal.displayed, wink.displayed);
  if (Math.max(Math.abs(raw.dx), Math.abs(raw.dy)) > 9)
    console.warn(
      name,
      "raw displacement exceeds 9 px; requires fixed PortraitLayer registration",
    );

  console.log(
    `${name}: raw (${raw.dx}, ${raw.dy}) px, displayed edge displacement (${dx}, ${dy}) px, correlation ${zero.toFixed(3)} → ${score.toFixed(3)}`,
  );
  if (
    Math.max(Math.abs(dx), Math.abs(dy)) > 9 ||
    !(zero >= 0.5 && raw.zero >= 0.5)
  ) {
    console.error(
      name,
      "FAIL: expected ≤9 px per axis and edge correlation ≥0.5",
    );
    process.exitCode = 1;
  }
}
await Promise.all(
  players.map((name, index) => inspect(name, "avatar", index, true)),
);
async function lineup(name, tiles, size, height) {
  const path = "test-results/" + name + ".png";
  await sharp({
    create: {
      width: size * tiles.length,
      height,
      channels: 3,
      background: "#ededed",
    },
  })
    .composite(tiles)
    .png()
    .toFile(path);
  console.log(path);
}
await lineup("characters", portraits, 300, 450);
await lineup("avatars", avatars, 160, 160);
console.log("65 WebPs decoded and size-checked.");
