import type { Mode } from "@/lib/types";

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
  onerror: () => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
}
type Constructor = new () => Recognition;

let preferRecorder = false;

export function record(
  mode: Mode | undefined,
  preview: (value: string) => void,
  ready: () => void,
  processing: () => void,
  finish: (text: string, message?: string) => void,
) {
  const api = window as Window & {
    SpeechRecognition?: Constructor;
    webkitSpeechRecognition?: Constructor;
  };
  const Recognizer = api.SpeechRecognition ?? api.webkitSpeechRecognition;
  const controller = new AbortController();
  let closed = false;
  let stopping = false;
  let recognition: Recognition | undefined;
  let recorder: MediaRecorder | undefined;
  let stream: MediaStream | undefined;
  let timer: number | undefined;
  let transcript = "";
  const release = () => stream?.getTracks().forEach((track) => track.stop());
  function close() {
    closed = true;
    clearTimeout(timer);
    controller.abort();
    recognition?.abort();
    if (recorder?.state === "recording") recorder.stop();
    release();
  }
  function done(text: string, message?: string) {
    if (closed) return;
    close();
    finish(text.trim(), message);
  }
  function stop() {
    if (closed || stopping) return;
    stopping = true;
    processing();
    clearTimeout(timer);
    timer = window.setTimeout(() => done(transcript), 22000);
    if (recorder) recorder.stop();
    else recognition?.stop();
  }
  function started() {
    ready();
    timer = window.setTimeout(stop, 60000);
  }
  async function capture() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed) return release();
      const mimeType = ["audio/webm", "audio/mp4", "audio/wav"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 64000,
      });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onerror = () => done("");
      recorder.onstop = async () => {
        release();
        if (closed) return;
        const form = new FormData();
        form.append(
          "audio",
          new Blob(chunks, { type: recorder?.mimeType }),
          "recording",
        );
        try {
          const res = await fetch("/api/asr", {
            method: "POST",
            body: form,
            signal: controller.signal,
          });
          const data = await res.json();
          done(data.text ?? "", data.message);
        } catch {
          done("");
        }
      };
      recorder.start();
      started();
    } catch {
      done("", "无法使用麦克风，请检查权限或切换文字输入。");
    }
  }
  if (Recognizer && !(mode === "live" && preferRecorder)) {
    try {
      recognition = new Recognizer();
      recognition.lang = "en-US";
      recognition.interimResults = recognition.continuous = true;
      recognition.onresult = ({ results }) => {
        transcript = Array.from(results, (r) => r[0].transcript.trim()).join(
          " ",
        );
        if (!closed) preview(transcript);
      };
      recognition.onerror = () => {
        if (closed) return;
        if (mode === "live" && window.MediaRecorder) {
          preferRecorder = true;
          done("", "浏览器识别失败，再次录音将使用服务端识别。");
        } else done("", "浏览器识别失败，请检查麦克风权限或使用文字输入。");
      };
      recognition.onend = () => done(transcript);
      recognition.start();
      started();
    } catch {
      done("");
    }
  } else if (mode !== "demo" && window.MediaRecorder && navigator.mediaDevices)
    void capture();
  else done("", "当前浏览器无法识别语音，请切换文字输入。");
  return { stop, close };
}
