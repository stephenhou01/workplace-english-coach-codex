import { request, key } from "../dashscope";
export async function POST(req: Request) {
  if (key)
    try {
      const { text, voice } = await req.json();
      if (typeof text === "string" && text.trim() && text.length <= 2000) {
        const audio = (
          await request(
            {
              model: "qwen3-tts-flash",
              input: {
                text,
                voice: typeof voice === "string" ? voice : "Cherry",
                language_type: "English",
              },
            },
            true,
          )
        ).output?.audio;
        if (audio?.url?.startsWith("https://"))
          return Response.json({ mode: "live", audioUrl: audio.url });
        if (audio?.data)
          return Response.json({
            mode: "live",
            audioBase64: audio.data,
            mimeType: "audio/wav",
          });
      }
    } catch {
      /* Browser speech synthesis remains available. */
    }
  return Response.json({
    mode: key ? "live" : "demo",
    fallbackBrowserTts: true,
  });
}
