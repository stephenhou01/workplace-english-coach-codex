import { useState, useRef, useEffect } from "react";
import { ArrowRight, Check, MessagesSquare, CalendarDays } from "lucide-react";
import { defaultCharacters, characters } from "@/lib/characters";
import { level, stages } from "@/lib/affinity";
import { localDate } from "@/lib/progress";
import type { Character, Progress, CharacterId, Mode } from "@/lib/types";
import { PlayerAvatar } from "./PlayerProfile";
import Portrait, { Avatar } from "./Portrait";
const roster = Object.values(defaultCharacters);
function Profile({
  c,
  xp,
  choose,
  selected,
}: {
  c: Character;
  xp: number;
  choose: () => void;
  selected: boolean;
}) {
  const [wink, blink] = useState(false);
  const timer = useRef<number>(undefined);
  function flash(ms: number) {
    clearTimeout(timer.current);
    blink(true);
    timer.current = window.setTimeout(() => blink(false), ms);
  }
  useEffect(() => {
    if (selected && matchMedia("(max-width:799px)").matches) flash(400);
    return () => clearTimeout(timer.current);
  }, [selected]);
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
          <Avatar c={c} />
          和她聊聊 <ArrowRight size={17} />
        </span>
      </span>
    </button>
  );
}
export default function CharacterLobby({
  progress: p,
  edit,
  enter,
  mode,
  toggle,
}: {
  progress: Progress;
  edit: () => void;
  enter: (id: CharacterId) => void;
  mode?: Mode;
  toggle: () => void;
}) {
  const [selected, select] = useState(
    defaultCharacters[p.lastScenario ?? "standup"].slug,
  );
  const touch = useRef(0);
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = p.practiceDays.filter(
    (day) => day >= localDate(monday) && day <= localDate(),
  ).length;
  return (
    <main className="lobby">
      <div className="headline">
        {p.adult && !p.focusMode && (
          <button
            className="playerBadge"
            aria-label="编辑我的档案"
            onClick={edit}
          >
            <PlayerAvatar playerName={p.playerName} avatarId={p.avatarId} />
            <span>{p.playerName}</span>
          </button>
        )}
        <h1>{p.focusMode ? "选择职场英语场景" : "今天想和谁练英语？"}</h1>
        <small>
          <CalendarDays size={15} />
          本周开口 {days} 天
        </small>
      </div>
      {p.focusMode ? (
        <div className="scenes">
          {roster.map((c) => (
            <button key={c.slug} onClick={() => enter(c.slug)}>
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
                  ].slug,
                );
            }}
          >
            {roster.map((c) => (
              <div
                key={c.slug}
                className={selected === c.slug ? "selected" : ""}
              >
                <Profile
                  c={c}
                  selected={selected === c.slug}
                  xp={p.characters[c.slug]?.xp ?? 0}
                  choose={() => enter(c.slug)}
                />
              </div>
            ))}
          </div>
          <div className="avatars">
            {roster.map((c) => (
              <button
                key={c.slug}
                aria-pressed={selected === c.slug}
                onClick={() => select(c.slug)}
              >
                <Avatar c={c} />
                {c.name}
                {selected === c.slug && <Check size={15} />}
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
