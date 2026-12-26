import { greetingFor } from "@/lib/characters";
import { Avatar } from "./Portrait";
import {
  useEffectEvent,
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
} from "react";
import { ChevronLeft } from "lucide-react";
import type { Character, Player, Turn, Mode, InputSource } from "@/lib/types";
import { level } from "@/lib/affinity";
import MessageList from "./MessageList";
import BottomControlBar from "./BottomControlBar";
import CharacterStage from "./CharacterStage";
import { SpeechContext, useSpeech } from "./speech";

export type Pending = Turn & { practiceTarget?: string };
export default function ChatWindow({
  c,
  player,
  turns,
  pending,
  submit,
  mode,
  xp = 0,
  capped,
  focus = false,
  back,
  menu,
  rate = 1,
  auto = false,
}: {
  c: Character;
  player: Player;
  turns: Turn[];
  pending?: Pending;
  submit: (t: Pending) => void;
  mode?: Mode;
  xp?: number;
  capped: boolean;
  focus?: boolean;
  back?: () => void;
  menu?: React.ReactNode;
  rate?: number;
  auto?: boolean;
}) {
  const [target, practice] = useState("");
  const [reaction, react] = useState<Turn>();
  const [hidden, hide] = useState("");
  const [miss, missed] = useState(false);
  const [compact, shrink] = useState(false);
  const speech = useSpeech(mode, rate, c.voice, c.pitch);
  const last = turns.at(-1);
  useEffect(() => {
    if (focus) react(undefined);
  }, [focus]);
  const lv = level(xp);
  const before = useRef({ lv, focus });
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    const increased = !before.current.focus && lv > before.current.lv;
    before.current = { lv, focus };
    if (!increased || focus || !last?.appliedAffinity) {
      setCelebrate(false);
      return;
    }
    setCelebrate(true);
    const timer = setTimeout(() => setCelebrate(false), 2500);
    return () => clearTimeout(timer);
  }, [lv, focus]);
  const previous = useRef(last);
  const attempt = useRef("");
  const [greeting] = useState(() =>
    greetingFor(c, level(xp), player.playerName),
  );
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    function resize() {
      const height = viewport?.height ?? innerHeight;
      shrink(height < 520 || height < innerHeight - 90);
      main.current!.style.height = height + "px";
      main.current!.style.top = (viewport?.offsetTop ?? 0) + "px";
    }
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
    };
  }, []);
  const respond = useEffectEvent((turn: Turn) => {
    if (!focus && !pending) react(turn);
  });
  const autoplay = useEffectEvent((text: string) => {
    if (auto && !pending) speech.play(text);
  });
  useLayoutEffect(() => {
    if (!last || last === previous.current || !last.feedback) return;
    previous.current = last;
    const f = last.feedback;
    hide(last.id);
    missed(
      !!attempt.current &&
        !f.affinity_reasons.some((r) => r.code === "practice"),
    );
    const a = setTimeout(() => respond(last), 150);
    const b = setTimeout(() => {
      hide("");
      autoplay(f.reply_en);
    }, 450);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [last]);
  function send(t: Pending) {
    speech.stop();
    react(undefined);
    practice("");
    missed(false);
    attempt.current = t.practiceTarget ?? "";
    submit(t);
  }
  const safe = last?.feedback?.reply_zh.includes("12356");
  const busy = !!pending && !pending.error;
  return (
    <SpeechContext.Provider value={speech}>
      <main
        ref={main}
        className={"chat" + (focus || compact || safe ? " plain" : "")}
      >
        <header>
          <button aria-label="返回大厅" onClick={back}>
            <ChevronLeft />
          </button>
          <div>
            {compact && !focus && (
              <>
                <Avatar c={c} />
                {xp}
              </>
            )}
          </div>
          <h1>
            {busy || hidden ? "对方正在输入…" : focus ? c.scenarioName : c.name}
            <small>
              {focus
                ? "专注模式"
                : compact
                  ? c.tags[0]
                  : `${c.tags[0]} · ${c.scenarioName}`}{" "}
              · AI 角色
            </small>
          </h1>
          {menu}
        </header>
        {!focus && !compact && !safe && (
          <CharacterStage
            playerName={player.playerName}
            capped={capped}
            celebrate={celebrate}
            c={c}
            turn={reaction}
            xp={xp}
          />
        )}
        <MessageList
          player={player}
          c={c}
          turns={pending ? [...turns, pending] : turns}
          hidden={hidden}
          focus={focus}
          practice={practice}
          retry={send}
          greeting={focus ? greetingFor(c, 1, player.playerName) : greeting}
        />
        {miss && !safe && (
          <div className="miss">
            差一点，再听一遍？
            <button
              onClick={() => {
                missed(false);
                practice(attempt.current);
              }}
            >
              再试一次
            </button>
          </div>
        )}
        <BottomControlBar
          character={c}
          hasTurns={!!last}
          target={target}
          practice={practice}
          mode={mode}
          busy={busy}
          focus={focus}
          send={(text, source: InputSource) =>
            send({
              text,
              source,
              id:
                crypto.randomUUID?.() ??
                crypto.getRandomValues(new Uint32Array(4)).join("-"),
              at: Date.now(),
              appliedAffinity: 0,
              practiceTarget: target || undefined,
            })
          }
        />
      </main>
    </SpeechContext.Provider>
  );
}
