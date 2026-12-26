import { PlayerAvatar } from "./PlayerProfile";
import { Avatar } from "./Portrait";
import { useLayoutEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import type { Character, Player, Turn } from "@/lib/types";
import CorrectionCard from "./CorrectionCard";
import { Speak } from "./speech";

function Translation({ text }: { text: string }) {
  const [shown, show] = useState(false);
  return (
    <>
      <button
        className="translation"
        aria-expanded={shown}
        onClick={() => show(!shown)}
      >
        中文提示
      </button>
      {shown && <small>{text}</small>}
    </>
  );
}

export default function MessageList({
  c,
  player,
  turns,
  focus,
  retry,
  practice,
  hidden,
  greeting,
}: {
  c: Character;
  player: Player;
  turns: Turn[];
  focus: boolean;
  retry: (t: Turn) => void;
  practice: (s: string) => void;
  hidden: string;
  greeting: string[];
}) {
  const [open, setOpen] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  useLayoutEffect(() => {
    const el = list.current!;
    const align = () => {
      const turn = el.lastElementChild as HTMLElement;
      el.scrollTop =
        turn.offsetHeight > el.clientHeight ? turn.offsetTop : el.scrollHeight;
    };
    align();
    const resize = new ResizeObserver(align);
    resize.observe(el);
    return () => resize.disconnect();
  }, [last, hidden]);
  function reply(en: string, zh: string) {
    return (
      <div className="reply">
        {focus ? (
          <img className="avatar" src="/coach.svg" alt="" />
        ) : (
          <Avatar c={c} />
        )}
        <div className="bubble">
          {en}
          <Translation text={zh} />
        </div>
        <Speak text={en} />
      </div>
    );
  }
  return (
    <div className="messages" ref={list} role="log">
      {reply(greeting[0], greeting[1])}
      {turns.map((t, i) => {
        const f = t.feedback;
        return (
          <article key={t.id}>
            {t.at - (turns[i - 1]?.at ?? 0) > 300000 && (
              <time>
                {new Date(t.at).toLocaleTimeString("zh-CN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>
            )}
            <div className="mine">
              {t.error && (
                <button aria-label="重发" onClick={() => retry(t)}>
                  <CircleAlert color="crimson" />
                </button>
              )}
              <div className="bubble">{t.text}</div>
              {focus ? (
                <img className="avatar" src="/coach.svg" alt="" />
              ) : (
                <PlayerAvatar
                  playerName={player.playerName}
                  avatarId={player.avatarId}
                />
              )}
            </div>
            {f && (
              <>
                {!f.reply_zh.includes("12356") && (
                  <CorrectionCard
                    text={t.text}
                    f={f}
                    open={open === t.id}
                    toggle={() => {
                      setOpen(open === t.id ? "" : t.id);
                      requestAnimationFrame(() =>
                        list.current
                          ?.querySelector(
                            ".correction:has([aria-expanded=true])",
                          )
                          ?.scrollIntoView({ block: "start" }),
                      );
                    }}
                    practice={(s) => {
                      setOpen("");
                      practice(s);
                    }}
                  />
                )}
                {hidden !== t.id && reply(f.reply_en, f.reply_zh)}
              </>
            )}
          </article>
        );
      })}
    </div>
  );
}
