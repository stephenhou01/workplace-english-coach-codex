import { completion, key } from "../dashscope";
export async function POST(req: Request) {
  if (key)
    try {
      const file = (await req.formData()).get("audio");
      if (file instanceof Blob && file.size && file.size <= 4_000_000) {
        const mime = file.type.split(";")[0];
        if (!/^audio\/(webm|mp4|wav|x-wav|mpeg|ogg)$/.test(mime))
          throw new Error("Unsupported audio");
        const data = `data:${mime};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
        const text = await completion({
          model: "qwen3-asr-flash",
          messages: [
            {
              role: "user",
              content: [{ type: "input_audio", input_audio: { data } }],
            },
          ],
          asr_options: { language: "en" },
        });
        return Response.json({ mode: "live", text });
      }
    } catch {
      /* Allow typing when transcription fails. */
    }
  return Response.json({
    mode: key ? "live" : "demo",
    text: "",
    fallbackRequired: true,
    message: key
      ? "未能识别语音，请重试或使用文字输入"
      : "当前为演示模式，请使用浏览器语音识别或文字输入",
  });
}
