const base = (
  process.env.DASHSCOPE_BASE_URL?.trim() || "https://dashscope.aliyuncs.com"
).replace(/\/+$/, "");
export const key = process.env.DASHSCOPE_API_KEY?.trim();
export const model = process.env.DASHSCOPE_LLM_MODEL || "qwen-flash";

export async function request(body: object, tts = false) {
  const path = tts
    ? "/api/v1/services/aigc/multimodal-generation/generation"
    : "/compatible-mode/v1/chat/completions";
  const response = await fetch(base + path, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(18000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Service unavailable");
  return (await response.json()) as {
    choices?: { message: { content: unknown } }[];
    output?: { audio?: { url?: string; data?: string } };
  };
}
export async function completion(body: object) {
  const content = (await request(body)).choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim())
    throw new Error("Empty completion");
  return content.trim();
}
