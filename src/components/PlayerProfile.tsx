import { useState } from "react";
import { avatars, type AvatarId, type Player } from "@/lib/types";
import { validName } from "@/lib/validation";
import { Sheet } from "./ConsentSheet";

export function PlayerAvatar({ playerName, avatarId }: Player) {
  const [failed, fail] = useState<AvatarId>();
  return failed === avatarId ? (
    <span
      className="avatar"
      style={{ background: avatars[avatarId][1], color: "white" }}
    >
      {Array.from(playerName)[0]}
    </span>
  ) : (
    <img
      className="avatar"
      src={`/avatars/${avatarId}.webp`}
      alt=""
      onError={() => fail(avatarId)}
    />
  );
}

export default function PlayerProfile({
  player,
  close,
  save,
}: {
  player: Player;
  close: () => void;
  save: (value: Player) => void;
}) {
  const [name, rename] = useState(player.playerName);
  const [avatarId, choose] = useState(player.avatarId);
  const playerName = validName(name);
  return (
    <Sheet close={close}>
      <h2>我的档案</h2>
      <form
        className="playerForm"
        onSubmit={(e) => {
          e.preventDefault();
          if (playerName) save({ playerName, avatarId });
        }}
      >
        <label>
          昵称
          <input
            value={name}
            onChange={(e) => rename(e.target.value)}
            aria-invalid={!playerName}
          />
        </label>
        {!playerName && (
          <span role="alert">名字请用 1–16 个汉字、字母或数字</span>
        )}
        <fieldset>
          <legend>选择头像</legend>
          {(Object.keys(avatars) as AvatarId[]).map((id) => (
            <button
              type="button"
              key={id}
              aria-pressed={id === avatarId}
              onClick={() => choose(id)}
            >
              <PlayerAvatar playerName={playerName ?? "Alex"} avatarId={id} />
              {avatars[id][0]}
            </button>
          ))}
        </fieldset>
        <button className="primary" disabled={!playerName}>
          保存档案
        </button>
        <button type="button" onClick={close}>
          取消
        </button>
      </form>
    </Sheet>
  );
}
