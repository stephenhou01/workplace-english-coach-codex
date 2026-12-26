import { useEffect, useState } from "react";
import { Sheet } from "./ConsentSheet";

export default function BreakReminder({ back }: { back: () => void }) {
  const [open, show] = useState(false);
  useEffect(() => {
    const limit = 7200000;
    let elapsed = 0,
      start = Date.now(),
      visible = !document.hidden;
    let timer: number;
    function update() {
      clearTimeout(timer);
      const now = Date.now();
      if (visible) elapsed += now - start;
      else if (now - start > 900000) elapsed = 0;
      start = now;
      visible = !document.hidden;
      if (elapsed >= limit) {
        show(true);
        elapsed = 0;
      }
      if (visible) timer = window.setTimeout(update, limit - elapsed);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  if (!open) return null;
  return (
    <Sheet close={() => show(false)}>
      <p>已经练了 2 小时，休息一下吧。对面是 AI 角色，随时可以回来。</p>
      <button
        className="primary"
        onClick={() => {
          show(false);
          back();
        }}
      >
        先休息
      </button>
      <button onClick={() => show(false)}>继续</button>
    </Sheet>
  );
}
