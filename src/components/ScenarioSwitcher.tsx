import {
  Users,
  Handshake,
  CalendarClock,
  BriefcaseBusiness,
  Coffee,
} from "lucide-react";
import { scenarios } from "@/lib/scenarios";
import type { Scenario, ScenarioId } from "@/lib/types";

const icons = [Users, Handshake, CalendarClock, BriefcaseBusiness, Coffee];

export default function ScenarioSwitcher({
  active,
  choose,
}: {
  active: ScenarioId;
  choose: (s: Scenario) => void;
}) {
  return (
    <aside>
      <nav aria-label="练习场景">
        <h2>练习场景</h2>
        {scenarios.map((s, i) => {
          const Icon = icons[i];
          return (
            <button
              key={s.id}
              aria-pressed={active === s.id}
              onClick={(e) => {
                choose(s);
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              <span className="symbol">
                <Icon size={20} />
              </span>
              <span>
                {s.name}
                <small>{s.title}</small>
              </span>
            </button>
          );
        })}
      </nav>
      <div className="encourage">
        <div aria-hidden="true" />
        <b>每天开口一点点</b>
        <p>Small steps, steady progress.</p>
      </div>
    </aside>
  );
}
