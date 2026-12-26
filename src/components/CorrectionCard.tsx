import { ArrowDown, CircleCheck, Sparkles, Lightbulb } from "lucide-react";
import type { Feedback } from "@/lib/types";
import { Speak } from "./speech";

function Changes({
  original,
  corrected,
}: {
  original: string;
  corrected: string;
}) {
  const words = new Set(original.toLowerCase().split(/[^a-z']+/));
  return corrected
    .split(/([a-z']+)/i)
    .map((word, i) =>
      i % 2 && !words.has(word.toLowerCase()) ? (
        <mark key={i}>{word}</mark>
      ) : (
        word
      ),
    );
}

export default function CorrectionCard({
  text,
  replyId,
  feedback: f,
}: {
  text: string;
  replyId: string;
  feedback: Feedback;
}) {
  return (
    <article className="card">
      <h3>
        <Sparkles size={17} />
        口语纠错
        <button
          className="reply-link"
          onClick={() =>
            document
              .getElementById(replyId)
              ?.scrollIntoView({ behavior: "smooth", block: "end" })
          }
        >
          AI Coach 已回复 <ArrowDown size={14} />
        </button>
      </h3>
      <p className="original">原句　{text}</p>
      {f.is_natural === true ? (
        <b className="natural">
          <CircleCheck size={16} />
          表达已自然
        </b>
      ) : (
        <div className="fix">
          <b>语法修正</b>
          <p>
            <Changes original={text} corrected={f.corrected_en} />
          </p>
          <Speak text={f.corrected_en} />
        </div>
      )}
      <div className="notes">
        <b>
          <Lightbulb size={16} />
          中文点拨
        </b>
        <ul>
          {f.grammar_notes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      </div>
      <h4>更地道的职场表达</h4>
      {f.better_expressions.map(({ text, tone, zh_hint }, i) => (
        <div className="alternative" key={i}>
          <span>{tone}</span>
          <div>
            {text}
            <small>{zh_hint}</small>
          </div>
          <Speak text={text} />
        </div>
      ))}
    </article>
  );
}
