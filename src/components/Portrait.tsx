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

export function Avatar({ c }: { c: Character }) {
  const [failed, fail] = useState(false);
  return failed ? (
    <span className="avatar" style={{ background: c.color, color: "white" }}>
      <UserRound size={22} />
    </span>
  ) : (
    <img
      className="avatar"
      src={"/characters/" + c.slug + "-avatar.webp"}
      alt=""
      onError={() => fail(true)}
    />
  );
}
