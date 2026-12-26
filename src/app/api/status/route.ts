import { key, model } from "../dashscope";
export const dynamic = "force-dynamic";
export function GET() {
  return Response.json({
    mode: key ? "live" : "demo",
    model,
    asrAvailable: !!key,
    ttsAvailable: !!key,
  });
}
