import { useState, useRef, useEffect } from "react";
import { ArrowRight, Check, MessagesSquare, CalendarDays } from "lucide-react";
import { characters } from "@/lib/characters";
import { level, stages } from "@/lib/affinity";
import { localDate } from "@/lib/progress";
import type { Character, Progress, ScenarioId, Mode } from "@/lib/types";
import Portrait from "./Portrait";
const roster = Object.values(characters);
function Profile({
  c,
  xp,
  choose,
}: {
  c: Character;
  xp: number;
  choose: () => void;
}) {
  const [wink, blink] = useState(false);
  const timer = useRef<number>(undefined);
  function flash(ms: number) {
    clearTimeout(timer.current);
    blink(true);
    timer.current = window.setTimeout(() => blink(false), ms);
  }
  useEffect(() => {
    if (matchMedia("(max-width:799px)").matches) flash(400);
    return () => clearTimeout(timer.current);
  }, []);
  const lv = level(xp);
  return (
    <button
      className="profile"
      style={{ "--accent": c.color } as React.CSSProperties}
      onClick={choose}
      onMouseEnter={() => flash(800)}
      onFocus={() => flash(800)}
    >
      <Portrait c={c} wink={wink} />
      <span className="info">
        <span className="rank">
          Lv.{lv} {stages[lv - 1]} · {xp}
        </span>
        <strong>{c.name}</strong>
        <span>
          {c.identity} · {c.scenarioName}
        </span>
        <span className="traits">
          {c.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </span>
        <span className="hook">{c.hook}</span>
        <span className="guide">攻略 · {c.tip}</span>
        <span className="desktopAction">
          <img
            className="avatar"
            src={"/characters/" + c.slug + "-avatar.webp"}
            alt=""
          />
          和她聊聊 <ArrowRight size={17} />
        </span>
      </span>
    </button>
  );
}
export default function CharacterLobby({
  progress: p,
  enter,
  mode,
  toggle,
}: {
  progress: Progress;
  enter: (id: ScenarioId) => void;
  mode?: Mode;
  toggle: () => void;
}) {
  const [selected, select] = useState(p.last ?? "standup");
  const touch = useRef(0);
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = p.practiceDays.filter(
    (day) => day >= localDate(monday) && day <= localDate(),
  ).length;
  return (
    <main className="lobby">
      <div className="headline">
        <h1>{p.focusMode ? "选择职场英语场景" : "今天想和谁练英语？"}</h1>
        <small>
          <CalendarDays size={15} />
          本周开口 {days} 天
        </small>
      </div>
      {p.focusMode ? (
        <div className="scenes">
          {roster.map((c) => (
            <button key={c.slug} onClick={() => enter(c.scenarioId)}>
              <MessagesSquare />
              {c.scenarioName}
              <ArrowRight />
            </button>
          ))}
          {p.adult && <button onClick={toggle}>关闭专注模式</button>}
        </div>
      ) : (
        <>
          <div
            className="profiles"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = touch.current - e.changedTouches[0].clientX;
              if (Math.abs(dx) > 40)
                select(
                  roster[
                    (roster.indexOf(characters[selected]) +
                      Math.sign(dx) +
                      roster.length) %
                      roster.length
                  ].scenarioId,
                );
            }}
          >
            {roster.map((c) => (
              <div
                key={c.slug}
                className={selected === c.scenarioId ? "selected" : ""}
              >
                <Profile
                  c={c}
                  xp={p.characters[c.scenarioId]?.xp ?? 0}
                  choose={() => enter(c.scenarioId)}
                />
              </div>
            ))}
          </div>
          <div className="avatars">
            {roster.map((c) => (
              <button
                key={c.slug}
                aria-pressed={selected === c.scenarioId}
                onClick={() => select(c.scenarioId)}
              >
                <img src={"/characters/" + c.slug + "-avatar.webp"} alt="" />
                {c.name}
                {selected === c.scenarioId && <Check size={15} />}
              </button>
            ))}
          </div>
          <button className="primary" onClick={() => enter(selected)}>
            和 {characters[selected].name} 聊聊 <ArrowRight size={20} />
          </button>
        </>
      )}
      <small>
        角色与对话由 AI 生成，均为虚构成年人{" "}
        {mode === "demo" && <b>演示模式</b>}
      </small>
    </main>
  );
}
