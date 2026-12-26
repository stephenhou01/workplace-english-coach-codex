# SPEC.md — 职场英语口语教练 H5 MVP (Workplace Spoken English Coach)

## 1. 产品定位与目标用户
- **目标用户**：中国职场人士（具备一定英语读写基础，但长期缺乏开口机会，需要克服开口恐惧、纠正中式英语病句，并掌握自然地道的职场表达）。
- **核心价值**：随时打开 H5，选一个真实职场场景，用语音或文字说一句英语，立刻获得：
  1. AI 教练自然、鼓励的英文职场回应（推动对话继续，配默认折叠的中文提示）；
  2. 一张结构清晰、可扫读的 **口语纠错卡片**（原句 → 语法修正 → 中文温和点拨 → 2–3 条带语气标签的地道职场表达，每条支持点击朗读）。

## 2. 技术栈与工程结构
- **框架**：Next.js（App Router）+ TypeScript + Tailwind CSS，确保零配置无缝部署到 Vercel。
- **目录约定**：
  - `src/app/page.tsx`：主界面入口
  - `src/app/layout.tsx` & `src/app/globals.css`：全局字体、主题变量、声波动画与移动端安全区适配
  - `src/app/api/status/route.ts`：返回当前运行模式（`live` / `demo`），严禁泄露任何密钥
  - `src/app/api/coach/route.ts`：口语教练对话与纠错接口（支持 DashScope 实时模式 + 本地智能演示模式）
  - `src/app/api/asr/route.ts`：服务端语音转文字代理（DashScope ASR + 演示模式兜底）
  - `src/app/api/tts/route.ts`：服务端英文语音合成代理（DashScope TTS + 演示模式浏览器朗读兜底）
  - `src/lib/scenarios.ts`：5 个核心职场场景定义、开场白与示范快捷短句
  - `src/lib/demo-coach.ts`：高质量本地英文病句检测、纠错改写与场景回复引擎（用于 Demo Mode）
  - `src/lib/types.ts`：前后端共享 TypeScript 类型定义
  - `src/components/`：拆分清晰的 UI 组件（场景切换栏、消息流与纠错卡片、底部语音/文字控制栏、音频播放工具）

## 3. 核心功能与接口契约

### 3.1 环境变量与安全边界
- 服务端环境变量：
  - `DASHSCOPE_API_KEY`：阿里云百炼 DashScope API Key（可选；未配置时自动进入演示模式）
  - `DASHSCOPE_LLM_MODEL`：默认 `qwen-flash`
- **严禁**将任何真实 API Key 写入代码、git 或 `.env`；提供 `.env.example` 仅作字段说明。
- 所有百炼 API 调用均在 Next.js 服务端 `src/app/api/` 完成，前端永不接触密钥。
- 百炼北京端点：`https://dashscope.aliyuncs.com`。

### 3.2 接口契约

#### `GET /api/status`
返回：
```json
{
  "mode": "live | demo",
  "model": "qwen-flash",
  "asrAvailable": true,
  "ttsAvailable": true
}
```

#### `POST /api/coach`
请求体：
```json
{
  "scenarioId": "standup | client-followup | pushback | interview | free-talk",
  "userText": "Yesterday I go to client office and discuss about the delay, I very sorry.",
  "history": [
    { "role": "assistant", "text": "..." },
    { "role": "user", "text": "..." }
  ]
}
```
响应体（严格 JSON）：
```json
{
  "mode": "live | demo",
  "reply_en": "Thanks for letting me know honestly. What caused the delay, and when can we expect the updated timeline?",
  "reply_zh": "谢谢你坦诚告知。是什么原因导致的延期？我们大概什么时候能拿到更新后的时间表？",
  "corrected_en": "Yesterday I went to the client's office and discussed the delay. I'm really sorry about that.",
  "is_natural": false,
  "grammar_notes": [
    "描述昨天发生的事情需要用一般过去时：go → went，discuss → discussed。",
    "discuss 是及物动词，后面直接加宾语，不需要加 about（discuss the delay）。",
    "英语形容词 sorry 前需要系动词 am：I very sorry → I'm very sorry。"
  ],
  "better_expressions": [
    {
      "text": "I met with the client yesterday to walk through the delay—apologies for the late update.",
      "tone": "更专业",
      "zh_hint": "用 walk through the delay 表达沟通延期细节，语气专业坦诚"
    },
    {
      "text": "Sorry for the hold-up; I visited the client yesterday and aligned on the delay.",
      "tone": "更简洁",
      "zh_hint": "简明扼要，适合快速同步进展"
    },
    {
      "text": "I'm really sorry about the delay—I went to the client's office yesterday to talk it through with them.",
      "tone": "更委婉",
      "zh_hint": "先致歉再说明已积极沟通，缓冲情绪"
    }
  ]
}
```
- **实时模式**：调用 `https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions`，模型取 `process.env.DASHSCOPE_LLM_MODEL || "qwen-flash"`，使用 `response_format: { type: "json_object" }` 并做健壮的 JSON 抽取与字段校验；若外部接口异常，优雅回退至本地纠错引擎并在 `mode` 中标注或返回清晰错误。
- **关键质量红线（实时与演示模式均须遵守）**：
  - 对明显语法错误或中式英语（如时态错误 `Yesterday I go`、多余介词 `discuss about`、缺系动词 `I very sorry`、主谓不一致、缺冠词、`because...so...`、`according to my opinion`、`return back` 等），**必须**真实纠错并设 `is_natural: false`，绝不能把病句标成“表达已自然”！
  - 仅当原句语法正确且表达自然时，`is_natural` 才可为 `true`，此时仍需给出 2–3 条更高阶的职场替换表达。

#### `POST /api/asr`
- 接收 `multipart/form-data` 中的 `audio` 文件（支持 webm/mp4/wav）。
- 实时模式（有 `DASHSCOPE_API_KEY`）：调用百炼 ASR 能力识别英文语音并返回 `{ mode: "live", text: "..." }`；若失败则返回 `{ mode: "live", text: "", fallbackRequired: true, message: "..." }`。
- 演示模式（无 Key）：返回 HTTP 200 `{ mode: "demo", text: "", fallbackRequired: true, message: "当前为演示模式，请使用浏览器语音识别或文字输入" }`。

#### `POST /api/tts`
- 接收 `{ text: string, voice?: string }`。
- 实时模式（有 `DASHSCOPE_API_KEY`）：调用百炼 TTS 接口合成英文语音，返回 `{ mode: "live", audioUrl?: string, audioBase64?: string, mimeType?: string }`；失败时返回 `{ mode: "live", fallbackBrowserTts: true }`。
- 演示模式（无 Key）：返回 HTTP 200 `{ mode: "demo", fallbackBrowserTts: true }`，前端自动使用浏览器 `window.speechSynthesis`（优先选择 `en-US` / `en-GB` 语音）朗读。

## 4. 5 个核心职场场景
1. **站会同步（Daily Standup）** — `standup`
   - 场景描述：向团队简短同步昨天进展、今天计划与阻塞项
   - AI 角色：Tech Lead
   - 开场白（英文 + 中文提示）+ 3 条示范快捷短句（其中至少 2 条包含真实常见中式病句，方便一键测试纠错卡片）
2. **客户需求跟进（Client Follow-up）** — `client-followup`
   - 场景描述：向客户汇报进度、解释延期或确认需求细节
   - AI 角色：Client Stakeholder
   - 示范快捷短句必须包含：`"Yesterday I go to client office and discuss about the delay, I very sorry."`
3. **委婉申请延期 / 拒绝加需求（Pushback on Timeline）** — `pushback`
   - 场景描述：面对临时加需求或紧迫截止日，专业地协商优先级与排期
   - AI 角色：Product Director
4. **英文面试自我介绍（Interview Self-Intro）** — `interview`
   - 场景描述：外企或出海团队面试开场，介绍背景与核心项目亮点
   - AI 角色：Hiring Manager
5. **职场自由聊（Free Talk）** — `free-talk`
   - 场景描述：茶水间/1-on-1 轻松聊天，练习自然开口不卡壳
   - AI 角色：International Teammate

## 5. UI / UX 视觉与交互规范（Mobile-First H5）
- **视觉气质**：温暖、克制、像精品日常口语练习 App（暖米白画布 `#FAF8F4`、纯白卡片 `#FFFFFF`、柔和暖灰边框 `#E8E2D8`、深灰墨色文字 `#1F2937`、主色深青绿 `#0F766E` + 暖琥珀 `#D97706` 用于纠错提示）。禁止廉价后台表格风或刺眼霓虹色。
- **响应式布局**：
  - 移动端（`390×844`）：全屏无横向溢出，顶部紧凑导航 + 演示模式细提示条 + 横向可滑场景胶囊 + 流畅对话区 + 底部人体工学录音/文字控制栏。
  - 桌面端（`1280×800`）：优雅居中布局（左侧精简场景列表 + 右侧主对话与练习工作台，总宽限 `max-w-5xl`），层次分明、不空洞。
- **交互细节**：
  - 切换场景后自动呈现该场景 AI 教练开场白（支持点击播放语音、点击展开中文提示），各场景对话历史在会话内保留并支持“重新开始本场景”。
  - **口语纠错卡片**：紧贴每条用户发言下方展示，信息层级清晰：
    - 原句（温和弱化）
    - 语法修正（高亮对比，无病句时显示绿色“表达已自然”标签）
    - 中文点拨（简洁条目）
    - 更地道的职场表达（2–3 条，每条带语气标签 `更委婉` / `更简洁` / `更专业` + 点击朗读图标按钮）
  - **底部人体工学控制栏**：
    - 快捷示范短句条（可一键点击直接发送体验纠错，也可收起/展开）；
    - 居中大号 **一键点击开始/结束录音按钮**（录音中展示实时计时器 `00:04` 与柔和声波动画；支持 Web Speech API 实时转写预览，不支持时自动提示或走 `/api/asr` / 文字输入）；
    - 一键切换 **文字输入框**（支持 Enter 发送，适合安静或嘈杂环境）。

## 6. 验收清单
1. `npm run build` 零报错、零 TypeScript 错误通过。
2. 本地 `npm run start` 访问首页返回 HTTP 200，移动端（390×844）与桌面端（1280×800）均无布局错位、无横向溢出、无控制台报错。
3. 演示模式下，调用 `POST /api/coach` 传入 `"Yesterday I go to client office and discuss about the delay, I very sorry."`，必须返回真实语法修正（`is_natural: false`、修正 `went` / `discussed` / 去掉 `about` / 补齐 `I'm`）、非空 `grammar_notes` 和至少 2 条 `better_expressions`。
4. 切换 5 个场景、发送示范短句、展开中文翻译、点击朗读按钮均正常工作。
5. 仓库中无任何明文密钥，`.gitignore` 完整覆盖 `.env*`、`.next`、`node_modules`。
