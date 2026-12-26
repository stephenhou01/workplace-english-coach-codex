# AGENTS.md — 职场英语口语教练开发约定

## 1. 工作原则
- 严格遵循同目录 `SPEC.md` 的功能需求、接口契约、视觉风格和验收清单。
- 保持代码干净、类型严格（TypeScript strict 模式无 `any` 滥用）、组件职责清晰。
- 严禁将任何真实 API Key 写入代码、配置文件或日志。

## 2. 常用命令
- 安装依赖：`npm install`
- 类型检查与生产构建：`npm run build`
- 本地启动生产服务：`npm run start -- -p 3099`

## 3. 不可破坏的约束
1. **演示模式兜底必须高质量**：当 `DASHSCOPE_API_KEY` 未配置时，`/api/coach` 必须能对常见中式英语与语法病句（特别是 `Yesterday I go to client office and discuss about the delay, I very sorry.` 等典型句式）做真实纠错，绝不可把明显病句标为 `is_natural: true`。
2. **服务端代理隔离密钥**：所有 DashScope 调用都在 `src/app/api/` 下执行，前端只调用站内 `/api/*`。
3. **移动端优先无溢出**：`390×844` 视口下不能出现横向滚动条，底部录音栏始终易于单手点击。
4. **Vercel 零配置兼容**：仅使用标准 Next.js App Router 能力，不依赖本地持久化数据库或外部守护进程。
