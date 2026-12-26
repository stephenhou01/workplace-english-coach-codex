import { useEffect, useRef, useState } from "react";
import type { Character, Turn, Mood } from "@/lib/types";
import Portrait from "./Portrait";
import { tapLimitLine } from "@/lib/characters";
import { level, stages } from "@/lib/affinity";
import { Heart, Sparkles } from "lucide-react";

const durations = {
  normal: 0,
  happy: 1600,
  wink: 1800,
  impressed: 2000,
  teasing: 1200,
};
export default function CharacterStage({
  playerName,
  c,
  turn,
  xp,
  celebrate,
  capped,
}: {
  playerName: string;
  c: Character;
  turn?: Turn;
  xp: number;
  celebrate: boolean;
  capped: boolean;
}) {
  const f = turn?.feedback;
  const lv = level(xp);
  const [mood, express] = useState<Mood>("normal");
  const [wink, blink] = useState(false);
  const [line, say] = useState<string[]>();
  const taps = useRef<number[]>([]);
  const count = useRef(0);
  const timers = useRef<number[]>([]);
  function stop() {
    timers.current.forEach(clearTimeout);
  }
  function pose(m: Mood, ms = durations[m]) {
    stop();
    express(m);
    blink(m === "wink" || m === "happy");
    timers.current = [
      window.setTimeout(() => blink(false), m === "happy" ? 240 : ms),
      window.setTimeout(() => express("normal"), ms),
    ];
  }
  const received = useRef(false);
  useEffect(() => {
    say(undefined);
    if (f) {
      received.current = true;
      pose(f.mood, f.highlight ? 2200 : durations[f.mood]);
    } else if (!received.current) pose("wink", 400);
    else pose("normal");

    return stop;
  }, [turn]);
  function tap() {
    const now = Date.now();
    if (now - (taps.current.at(-1) ?? 0) < 800) return;
    taps.current = taps.current.filter((t) => now - t < 60000);
    taps.current.push(now);
    say(
      taps.current.length >= 6 ? [tapLimitLine] : c.taps[count.current++ % 3],
    );
    pose("wink", 400);
  }
  const highlight = mood === "wink" && !line && !!f?.highlight;
  const reason =
    f?.affinity_reasons.find((r) => r.code === "practice") ??
    f?.affinity_reasons.find((r) => r.code === "emotion") ??
    f?.affinity_reasons[0];
  return (
    <aside
      className="stage"
      data-level={lv}
      style={{ "--accent": c.color } as React.CSSProperties}
    >
      <div className="reaction" data-shake={mood === "teasing"}>
        {line?.[0] ?? f?.character_reaction_en ?? c.scenarioName}
        <small>{line ? line[1] : (f?.emotion_comment ?? c.tip)}</small>
        {f && !line && (
          <div className="score">
            情绪价值{" "}
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} data-lit={i < f.emotion_score} />
            ))}
            {!!turn?.appliedAffinity && (
              <b key={turn.id}>
                {reason?.label} +{turn.appliedAffinity}
              </b>
            )}
          </div>
        )}
      </div>
      <div className="bond">
        <Heart size={14} fill="currentColor" />
        Lv.{lv} {stages[lv - 1]} · {xp}
        <progress value={xp} max={[30, 120, 300, 300][lv - 1]} />
      </div>
      <button
        className="portrait"
        data-mood={mood}
        data-highlight={highlight}
        aria-label={"和 " + c.name + " 互动"}
        onClick={tap}
      >
        <Portrait c={c} wink={wink} />
        {mood === "wink" &&
          f?.mood === "wink" &&
          !line &&
          Array.from({ length: highlight ? 8 : 5 }, (_, i) => (
            <Heart
              className="float"
              key={i}
              style={{
                left: (i % 2 ? 80 : 6) + (i % 3) * 4 + "%",
                animationDelay: i * 0.11 + "s",
              }}
              fill="currentColor"
              size={12 + (i % 5) * 2}
            />
          ))}
        {mood === "impressed" && <Sparkles className="spark" />}
      </button>
      {capped && <small className="cap">今天的好感度已满，练习反馈照常</small>}
      {celebrate && (
        <div className="levelup">
          {playerName}，升到{stages[lv - 1]}了 · Lv.{lv}
          <small>下次见面会有新的问候</small>
          {!!turn?.appliedAffinity && (
            <b>
              {reason?.label} +{turn.appliedAffinity}
            </b>
          )}
        </div>
      )}
    </aside>
  );
}
