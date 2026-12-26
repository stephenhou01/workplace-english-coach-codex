import type { Character, Turn } from "@/lib/types";
import PortraitLayer from "./PortraitLayer";
import { level, stages } from "@/lib/affinity";
import { Heart } from "lucide-react";
export default function CharacterStage({
  c,
  turn,
  xp,
}: {
  c: Character;
  turn?: Turn;
  xp: number;
}) {
  const f = turn?.feedback;
  const lv = level(xp);
  return (
    <aside
      className="stage"
      style={{ "--accent": c.color } as React.CSSProperties}
    >
      <div className="reaction">
        {f?.character_reaction_en ?? c.scenarioName}
        <small>{f?.emotion_comment ?? c.tip}</small>
      </div>
      <div className="bond">
        <Heart size={14} fill="currentColor" />
        Lv.{lv} {stages[lv - 1]} · {xp}
        <progress value={xp} max={[30, 120, 300, 300][lv - 1]} />
      </div>
      <div className="portrait">
        <PortraitLayer character={c} pose="normal" />
      </div>
    </aside>
  );
}
