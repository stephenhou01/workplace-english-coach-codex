import { portraitFrame } from "@/lib/characters";
import type { Character } from "@/lib/types";

export default function PortraitLayer({
  character,
  pose,
  className,
  onError,
}: {
  character: Character;
  pose: "normal" | "wink";
  className?: string;
  onError?: () => void;
}) {
  const { slug } = character;
  const { left, top, width, height } = portraitFrame(slug, pose);
  return (
    <svg
      aria-hidden="true"
      className={className}
      overflow="hidden"
      viewBox={`${left} ${top} ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <image
        href={`/characters/${slug}-${pose}.webp`}
        width="900"
        height="1350"
        onError={onError}
      />
    </svg>
  );
}
