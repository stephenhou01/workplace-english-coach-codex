import { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  CalendarDays,
  LayoutGrid,
} from "lucide-react";
import { resolveCharacter, characters } from "@/lib/characters";
import { scenarios } from "@/lib/scenarios";
import { level, stages } from "@/lib/affinity";
import { localDate } from "@/lib/progress";
import type {
  Character,
  Progress,
  CharacterId,
  Mode,
  ScenarioId,
} from "@/lib/types";
import { PlayerAvatar } from "./PlayerProfile";
import Portrait, { Avatar } from "./Portrait";

const groups = scenarios.map((s) => ({
  ...s,
  partners: Object.values(characters).filter((c) => c.scenarioId === s.id),
}));
export type LobbyView = ScenarioId | "gallery" | undefined;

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
  function flash() {
    if (!matchMedia("(min-width:800px)").matches) return;
    clearTimeout(timer.current);
    blink(true);
    timer.current = window.setTimeout(() => blink(false), 800);
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  const lv = level(xp);
  return (
    <button
      className="profile"
      aria-pressed={selected}
      style={{ "--accent": c.color } as React.CSSProperties}
      onClick={choose}
      onMouseEnter={flash}
      onFocus={flash}
    >
      <Portrait c={c} wink={wink} />
      {selected && <Check className="picked" size={24} />}
      <span className="info">
        <span className="partnerName">
          <strong>{c.name}</strong>
          <span>
            Lv.{lv} {stages[lv - 1]} · {xp}
          </span>
        </span>
        <span className="traits">{c.tags.join(" · ")}</span>
        <span>{c.hook}</span>
        <span className="guide">攻略 · {c.tip}</span>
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
  view,
  browse,
  back,
}: {
  progress: Progress;
  edit: () => void;
  enter: (id: CharacterId) => void;
  mode?: Mode;
  toggle: () => void;
  view: LobbyView;
  browse: (view: NonNullable<LobbyView>) => void;
  back: () => void;
}) {
  const [choice, choose] = useState<CharacterId>();
  const touch = useRef(0);
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = p.practiceDays.filter(
    (day) => day >= localDate(monday) && day <= localDate(),
  ).length;
  const xp = (c: Character) => p.characters[c.slug]?.xp ?? 0;
  if (view === "gallery")
    return (
      <main className="gallery">
        <h1>
          <button aria-label="返回场景" onClick={back}>
            <ChevronLeft />
          </button>
          全角色图鉴
        </h1>
        {groups.map((s) => (
          <section key={s.id}>
            <h2>{s.name}</h2>
            <div>
              {s.partners.map((c) => (
                <button key={c.slug} onClick={() => enter(c.slug)}>
                  {!p.focusMode && <Avatar c={c} />}
                  {c.name}
                </button>
              ))}
            </div>
          </section>
        ))}
      </main>
    );
  const scene =
    groups.find((s) => s.id === (view ?? p.lastScenario)) ?? groups[0];
  const selected = resolveCharacter(scene.id, choice ?? p.lastCharacter);
  return (
    <main className="lobby" data-partners={!!view}>
      <section className="chooser">
        {!p.focusMode && (
          <div className="headline">
            <button
              className="playerBadge"
              aria-label="编辑我的档案"
              onClick={edit}
            >
              <PlayerAvatar {...p} />
              <span>{p.playerName}</span>
            </button>
            <small>
              <CalendarDays size={15} />
              本周开口 {days} 天
            </small>
          </div>
        )}
        <h1>今天想练哪件事？</h1>
        <div className="scenes">
          {groups.map((s) => {
            const best = s.partners.reduce((a, b) => (xp(a) >= xp(b) ? a : b));
            return (
              <button
                key={s.id}
                aria-pressed={scene.id === s.id}
                onClick={() => browse(s.id)}
              >
                {!p.focusMode && <Avatar key={best.slug} c={best} />}
                <span>
                  {s.name}
                  {!p.focusMode && <small>{s.description}</small>}
                </span>
                <ArrowRight size={18} />
              </button>
            );
          })}
        </div>
        <button className="browse" onClick={() => browse("gallery")}>
          <LayoutGrid size={18} />
          浏览全部 20 位搭档
        </button>
        {p.focusMode ? (
          p.adult && <button onClick={toggle}>关闭专注模式</button>
        ) : (
          <small>
            角色与对话由 AI 生成，均为虚构成年人{" "}
            {mode === "demo" && <b>演示模式</b>}
          </small>
        )}
      </section>
      <section className="partners">
        <h2>
          {view && (
            <button aria-label="返回场景" onClick={back}>
              <ChevronLeft />
            </button>
          )}
          {scene.name} · 选搭档
        </h2>
        <div
          className="profiles"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            const dx = touch.current - e.changedTouches[0].clientX;
            if (Math.abs(dx) < 40 || p.focusMode) return;
            const list = scene.partners;
            choose(
              list[
                (list.indexOf(selected) + Math.sign(dx) + list.length) %
                  list.length
              ].slug,
            );
          }}
        >
          {scene.partners.map((c) =>
            p.focusMode ? (
              <button
                className="plainPartner"
                key={c.slug}
                onClick={() => enter(c.slug)}
              >
                {c.name}
              </button>
            ) : (
              <Profile
                key={c.slug}
                c={c}
                xp={xp(c)}
                selected={selected.slug === c.slug}
                choose={() => enter(c.slug)}
              />
            ),
          )}
        </div>
        <button className="primary" onClick={() => enter(selected.slug)}>
          和 {selected.name} 聊聊 <ArrowRight size={20} />
        </button>
        {p.focusMode && p.adult && view && (
          <button className="mobileToggle" onClick={toggle}>
            关闭专注模式
          </button>
        )}
      </section>
    </main>
  );
}
