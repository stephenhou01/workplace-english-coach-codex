# AGENTS.md — 职场英语口语教练开发约定（V3.1）

## 1. 分工与依据

- `SPEC.md` 是 V3.1 的唯一依据。开工前完整读一遍，再按第 9.1 节 T0–T7 的顺序执行。V3 的 S0–S8 已完成，不要重做，除非回归失败。
- **Codex CLI**：编码、测试、按文件约定接入立绘和玩家头像。
- **Claude Opus 5.6**：规划、Code Review（`SPEC.md` 10.5）、线上消费者复查（10.6）。
- 20 位角色的英文生图提示词不在 `SPEC.md` 里，也不由 Codex 在本轮自行编写后当作规格。素材未交付时用剪影开发，但不得宣布完成。
- 规格有矛盾、无法实现，或实测与规格不符时，停下该项并在汇报中写明证据和建议，不要自行改规格或降低标准。其他不受影响的步骤继续做。

## 2. 常用命令

- 安装依赖：`npm ci`
- 类型检查与生产构建：`npm run build`（构建前先 `npm run typecheck`）
- 本地启动生产服务：`npm run start -- -p 3099`
- 提交前门禁：`npm run verify`。它依次执行 `typecheck`、`build`、`check:assets`、`test:api`、`test:ui`。

`tests/demo.mjs` 不得修改、删除或跳过。旧请求只传 `scenarioId` 时，必须落到该场景默认角色，这样这份测试才能继续通过。V3.1 允许更新 `tests/affinity.mjs`、`tests/engine.mjs`、`tests/contract.mjs`、`tests/live-mock.mjs`、`tests/progress.mjs`、`tests/ui.mjs` 和 `scripts/check-assets.mjs`。

## 3. 不可破坏的约束

1. **纠错真实**：明显病句绝不能标为 `is_natural: true`，实时与演示模式都一样。演示模式没有密钥也必须真实纠错。越界搭讪句也要按原句纠错，不得换成无关句子；这类句子好感度为 0。
2. **场景和角色分开**：`scenarioId` 决定练什么，`characterId` 决定和谁练。二者不匹配或缺失时，回退到该场景默认角色，不返回 400。
3. **旧契约兼容**：`/api/coach` 原有请求和响应字段的名称、含义不变。`characterId`、`playerName` 可选。`playerName` 缺失或非法时按 `Alex`。
4. **计分只有一处**：`affinity_delta`、`mood` 和高光判定由服务端调用 `src/lib/affinity.ts` 计算。模型返回的分数一律忽略，前端不重算。高光上限 14，普通上限 12，示范句上限 4。
5. **先夸再问**：有效发言的 `reply_en` 先肯定并叫出玩家昵称，再以问题推进。措辞必须符合当前角色的说话风格。语法有错时可以肯定态度或内容，不得夸奖语法。调情内容不得进入 `reply_en`、`corrected_en`、`better_expressions`。
6. **进度按角色独立**：20 位角色各自保存好感度、等级和聊天记录。写入 `wec.progress.v31`，键为 `characterId`。旧键 `wec.progress.v3` 只用于迁移，迁到各场景默认角色。
7. **密钥隔离**：DashScope 只在 `src/app/api/` 调用。真实密钥、用户对话不得写入代码、日志、测试数据或提交记录。
8. **移动端优先**：390×844、390×664、360×640 都没有横向滚动，聊天区 ≥ 视口的 55%，录音按钮始终可单手点击。中文提示默认折叠。大厅先选 5 个场景，再选该场景的 4 位搭档。
9. **Vercel 零配置**：不依赖数据库、本地文件写入或常驻进程。用户进度、昵称和头像选择只存浏览器本机。
10. **角色边界**：20 位角色均为虚构成年女性，年龄 27–38 岁。`mia`、`daisy`、`nora`、`stella` 禁止幼态。未满 18 岁只能使用专注模式，且不能绕过，也不进入玩家档案。不出现性内容、挽留用户或愧疚式文案。
11. **素材**：角色立绘放在 `public/characters/<slug>-{normal,wink,avatar}.webp`，玩家头像放在 `public/avatars/male-1.webp` 至 `male-5.webp`。`<slug>` 必须与 `SPEC.md` 6.1 完全一致。保留 `PortraitLayer` 对齐。不得用网图或未经授权的真人照片代替。

## 4. 代码约定

- TypeScript strict，不用 `any` 绕过检查。外部输入（请求体、模型输出、本机存储、昵称、`characterId`）先校验再使用。昵称只按文本渲染。
- 角色数据和文案只放 `src/lib/characters.ts`。默认 5 位沿用 `SPEC.md` 6.2 原文；新增 15 位至少使用 6.2.1 的开场白，并按 6.1 的说话风格补齐其余句子。
- 不引入动画库、状态管理库或 UI 组件库。允许新增的开发依赖：`playwright`、`sharp`。
- 不为某条测试输入写特判。`naturalLines` 只收录 `SPEC.md` 5.4 指定的句子。
- 动效用 CSS，只改 `transform` 和 `opacity`，并支持 `prefers-reduced-motion`。
- 注释只解释不明显的原因或限制。

## 5. 提交与汇报

- 从 `main` 新建分支。每个步骤至少一次独立提交，提交前通过该步门禁。
- 不直接推送 `main`，不自行合并或部署到生产环境。
- 完成后按此格式汇报：
  1. T0–T7 各步骤状态：完成 / 部分完成 / 受阻，附提交号。
  2. `npm run verify` 的实际输出摘要（通过数、失败数）。
  3. `SPEC.md` 10.4 的截图路径。
  4. 与规格不一致之处、占位素材、未验证项（例如没有密钥，未试听实时音色，或 20 位立绘尚未交付）。
- 没跑过的检查写「未验证」，不得写成通过。立绘或男头像仍是占位图时，不得宣布 V3.1 完成。
