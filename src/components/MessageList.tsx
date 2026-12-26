import { useLayoutEffect, useRef, useState } from "react";
import { Languages, ChevronDown } from "lucide-react";
import type { Scenario, Turn } from "@/lib/types";
import CorrectionCard from "./CorrectionCard";
import { Speak } from "./speech";

function Coach({
  id,
  role,
  text,
  hint,
}: {
  id?: string;
  role: string;
  text: string;
  hint: string;
}) {
  const [open, toggle] = useState(false);
  return (
    <article id={id} className="coach">
      <div className="avatar" />
      <div>
        <div className="author">
          AI Coach <span>{role}</span>
        </div>
        <div className="bubble">
          <p lang="en">{text}</p>
          {open && <p className="translation">{hint}</p>}
          <div className="actions">
            <Speak text={text} label />
            <button aria-expanded={open} onClick={() => toggle(!open)}>
              <Languages size={16} />
              {open ? "收起中文" : "中文提示"}
              <ChevronDown size={14} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function MessageList({
  scenario,
  turns,
  retry,
}: {
  scenario: Scenario;
  turns: Turn[];
  retry: () => void;
}) {
  const latest = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  useLayoutEffect(() => {
    const turn = latest.current;
    if (!turn) return;
    const target = turn.querySelector(".card") ?? turn;
    target.scrollIntoView({
      block: "start",
      behavior: last?.feedback ? "smooth" : "auto",
    });
  }, [last]);
  return (
    <div className="messages" role="log" aria-label="练习对话">
      <Coach
        role={scenario.role}
        text={scenario.opening}
        hint={scenario.hint}
      />
      {!turns.length && (
        <p className="guide">
          点下方「示范短句」一键体验口语纠错卡，或点击麦克风直接开口说英语（支持随时切文字）
        </p>
      )}
      {turns.map(({ text, feedback, error }, i) => (
        <div
          key={i}
          ref={i === turns.length - 1 ? latest : undefined}
          className="turn"
        >
          <p className="mine" lang="en">
            {text}
          </p>
          {feedback ? (
            <>
              <CorrectionCard
                text={text}
                feedback={feedback}
                replyId={`reply-${i}`}
              />
              <Coach
                id={`reply-${i}`}
                role={scenario.role}
                text={feedback.reply_en}
                hint={feedback.reply_zh}
              />
            </>
          ) : error ? (
            <p>
              发送失败，请检查网络或输入长度。
              {i === turns.length - 1 && <button onClick={retry}>重试</button>}
            </p>
          ) : (
            <p>教练正在整理建议…</p>
          )}
        </div>
      ))}
    </div>
  );
}
