import { useEffect, useState } from "react";
import type { Character } from "@/lib/types";
import PortraitLayer from "./PortraitLayer";
import { UserRound } from "lucide-react";

export default function Portrait({ c, wink }: { c: Character; wink: boolean }) {
  const [state, set] = useState("loading");
  useEffect(() => {
    let active = true;
    Promise.all(
      ["normal", "wink"].map((pose) => {
        const img = new Image();
        img.src = "/characters/" + c.slug + "-" + pose + ".webp";
        return img.decode();
      }),
    ).then(
      () => {
        if (active) set("ready");
      },
      () => {
        if (active) set("failed");
      },
    );
    return () => {
      active = false;
    };
  }, [c]);
  return (
    <span className="frames" data-wink={wink}>
      {state === "ready" ? (
        <>
          <PortraitLayer
            character={c}
            pose="normal"
            onError={() => set("failed")}
          />
          <PortraitLayer
            character={c}
            pose="wink"
            onError={() => set("failed")}
          />
        </>
      ) : (
        <UserRound className="silhouette" fill="currentColor" strokeWidth={1} />
      )}
    </span>
  );
}
