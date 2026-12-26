import type { Feedback } from "@/lib/types";
import { normalize } from "@/lib/affinity";
import { Speak } from "./speech";
import { Repeat2, ChevronDown } from "lucide-react";

function highlight(original: string, corrected: string) {
  const words = original.split(/\s+/);
  let cursor = 0;
  return corrected.split(/(\s+)/).map((word, i) => {
    if (!word.trim()) return word;
    const index = words.indexOf(word, cursor);
    if (index < 0) return <mark key={i}>{word}</mark>;
    cursor = index + 1;
    return word;
  });
}
export default function CorrectionCard({
  text,
  f,
  open,
  toggle,
  practice,
}: {
  text: string;
  f: Feedback;
  open: boolean;
  toggle: () => void;
  practice: (s: string) => void;
}) {
  const changed =
    !f.is_natural && normalize(text) !== normalize(f.corrected_en);
  const line = changed ? f.corrected_en : f.better_expressions[0].text;
  return (
    <section className="correction">
      <strong
        className={f.is_natural ? "natural" : changed ? "changed" : "neutral"}
      >
        {f.is_natural
          ? "表达已自然"
          : changed
            ? "帮你改好了 · " + f.grammar_notes.length + " 处"
            : "没发现明显错误，看看更地道的说法"}
      </strong>
      <p>{changed ? highlight(text, line) : line}</p>
      <div className="actions">
        <Speak label text={line} />
        <button onClick={() => practice(line)}>
          <Repeat2 size={17} />
          跟着说一遍
        </button>
        <button aria-expanded={open} onClick={toggle}>
          {open ? "收起" : "看讲解"}
          <ChevronDown size={14} />
        </button>
      </div>
      {open && (
        <div className="details">
          <b>原句</b>
          <p>{text}</p>
          {changed && (
            <>
              <b>语法修正</b>
              <p>{highlight(text, f.corrected_en)}</p>
            </>
          )}
          <b>中文点拨</b>
          {f.grammar_notes.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
          <b>更地道的表达</b>
          {f.better_expressions.map((e, i) => (
            <div key={i}>
              <p>{e.text}</p>
              <small>{e.zh_hint}</small>
              <div className="actions">
                {e.tone}
                <Speak text={e.text} />
                <button onClick={() => practice(e.text)}>跟着说</button>
              </div>
            </div>
          ))}
          <button onClick={toggle}>收起讲解</button>
        </div>
      )}
    </section>
  );
}
