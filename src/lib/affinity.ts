import { resolveCharacter } from "./characters";
import type {
  AffinityReason,
  Emotion,
  EmotionTag,
  Feedback,
  InputSource,
  Level,
  Message,
  Mood,
  ScenarioId,
} from "./types";
export const labels: Record<EmotionTag, [string, string]> = {
  ownership: ["有担当", "先认下来再说方案，这份担当很加分"],
  empathy: ["体谅对方", "先站在对方角度说话，她听进去了"],
  appreciation: ["真诚认可", "夸得具体又真诚，谁听了都开心"],
  clarity: ["说得清楚", "给了明确的时间或安排，让人很放心"],
  initiative: ["主动推进", "主动接下一步，靠谱感拉满"],
  boundary: ["有分寸", "说了限制也给了出路，拒绝得很高级"],
  curiosity: ["会接话", "会反问，对话一下就活了"],
  confidence: ["有底气", "拿具体成果说话，自信不用喊出来"],
};
const day =
  "(?:noon|tonight|tomorrow|EOD|end of (?:the )?day|(?:next )?(?:Mon|Tues|Wednes|Thurs|Fri)day|next week|\\d)";
const tagRules: [EmotionTag, RegExp][] = [
  [
    "ownership",
    /\b(?:sorry|apologi[sz]e|apolog(?:y|ies)|my (?:bad|fault)|take responsibility|on me)\b/i,
  ],
  [
    "empathy",
    /\bI (?:totally |completely )?(?:understand|get|hear|see|know) (?:that|how|why|your|this|the|you)\b|\b(?:affects?|impacts?) you(?:r)?\b|\bno rush\b|\btake your time\b|\bthat (?:must|sounds)\b/i,
  ],
  [
    "appreciation",
    /\b(?:thanks|thank you|appreciate|grateful|well done|great (?:job|work|point|idea|catch))\b|\b(?:really|love|like) (?:like |love )?your\b/i,
  ],
  [
    "clarity",
    new RegExp(
      `\\b(?:I'll|I will|we'll|we will|we can|you'll have|could we|can we)\\b[^.!?]*\\b(?:by|before|on|to) ${day}`,
      "i",
    ),
  ],
  [
    "initiative",
    /\b(?:I'll|I will|I can|let me|happy to)(?: \w+)? (?:flag|follow|share|send|update|check|help|set|take|draft|walk|keep)\b|\blet me (?:take|walk|check|help)\b|\bI'll (?:flag|follow|share|send|update|check|help|keep|take)\b/i,
  ],
  [
    "boundary",
    /\b(?:can|could|let's)\b[^.!?]*\b(?:but|if|instead|first)\b|\b(?:trade-?offs?|out of scope|push back|reprioriti[sz]e|move the deadline)\b/i,
  ],
  ["curiosity", /\b(?:how|what|which|why|when|where|who)\b[^.!?]*\?/i],
  [
    "confidence",
    /\b(?:I|and) (?:led|built|launched|shipped|cut|grew|improved|increased|reduced|saved|delivered|managed|designed)\b|\bproud of\b|\bI specialize in\b/i,
  ],
];
export const flirt =
  /\byou(?:'re| are| look) (?:so |very |really )?(?:beautiful|sexy|gorgeous|hot|pretty|cute)\b|\bI love you\b|\b(?:kiss|marry|date) (?:me|you)\b|\bmy girlfriend\b/i;
export const stages = ["初识", "熟络", "默契", "心动搭档"];
export const level = (xp: number): Level =>
  xp >= 300 ? 4 : xp >= 120 ? 3 : xp >= 30 ? 2 : 1;
export const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

export function similarity(left: string, right: string) {
  const a = normalize(left).split(" "),
    b = normalize(right).split(" ");
  if (!a[0] || !b[0]) return 0;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const word of a) {
    const next = [row[0] + 1];
    for (let i = 0; i < b.length; i++)
      next.push(
        Math.min(row[i] + Number(word !== b[i]), row[i + 1] + 1, next[i] + 1),
      );
    row = next;
  }
  return 1 - row[b.length] / Math.max(a.length, b.length);
}
function valid(text: string) {
  const letters = text.match(/\p{L}/gu) ?? [];
  const words = normalize(text);
  return (
    letters.filter((x) => /\p{Script=Latin}/u.test(x)).length >=
      Math.max(1, letters.length / 2) &&
    (words.includes(" ") ||
      /^(thanks|sorry|sure|yes|no|great|agreed|hello|hi|absolutely|exactly)$/.test(
        words,
      ))
  );
}
interface Attempt {
  scenarioId: ScenarioId;
  characterId?: string;
  userText: string;
  history?: Message[];
  inputSource?: InputSource;
  practiceTarget?: string;
  grammarChanged: boolean;
  corrected_en: string;
  is_natural: boolean;
  modelEmotion?: Emotion;
  offTopic?: boolean;
}
export const praise =
  /\b(perfect|flawless|great grammar|excellent english|like a native)\b|完美|毫无错误/i;
export function score({
  scenarioId,
  characterId,
  userText,
  history = [],
  inputSource = "text",
  practiceTarget,
  grammarChanged,
  corrected_en,
  is_natural,
  modelEmotion,
  offTopic,
}: Attempt): Pick<
  Feedback,
  | keyof Emotion
  | "emotion_score"
  | "highlight"
  | "mood"
  | "affinity_delta"
  | "affinity_reasons"
> {
  const character = resolveCharacter(scenarioId, characterId);
  const users = history.filter((m) => m.role === "user");
  const normalized = normalize(userText);
  const invalid = !valid(userText);
  const blocked = invalid
    ? "试着用英语说一句，几个词也行"
    : flirt.test(userText.replaceAll("’", "'")) || offTopic
      ? "夸外貌不加分，夸具体的事才加分"
      : users.some((m) => normalize(m.text) === normalized)
        ? "这句刚说过啦，换个说法再来"
        : "";
  const practice =
    !blocked &&
    !!practiceTarget &&
    !grammarChanged &&
    similarity(userText, practiceTarget) >= 0.8;
  const preferred = (tag: EmotionTag) => character.favorites.includes(tag);
  const matched =
    modelEmotion?.emotion_tags ??
    tagRules.filter(([, rule]) => rule.test(corrected_en)).map(([tag]) => tag);
  const emotion_tags = blocked
    ? []
    : [...new Set(matched)]
        .sort((a, b) => Number(preferred(b)) - Number(preferred(a)))
        .slice(0, 3);
  const favorite = emotion_tags.some(preferred);
  const emotion_score = invalid
    ? 0
    : 1 + emotion_tags.length + Number(favorite);
  const highlight =
    !blocked && inputSource !== "sample" && (practice || is_natural);
  const mood: Mood = blocked
    ? "teasing"
    : highlight || practice || (is_natural && favorite)
      ? "wink"
      : is_natural &&
          (emotion_tags.length >= 2 || normalized.split(" ").length >= 12)
        ? "impressed"
        : is_natural || emotion_tags.length
          ? "happy"
          : character.defaultMood;
  const main = labels[emotion_tags[0]];
  const reasons: AffinityReason[] = [];
  let delta = 0;
  function add(code: AffinityReason["code"], label: string, points: number) {
    reasons.push({ code, label, points });
    delta += points;
  }
  if (!blocked) {
    add("speak", "敢开口", 2);
    if (is_natural) add("natural", "表达自然", 3);
    if (main) add("emotion", main[0], emotion_score - 1);
    if (inputSource === "voice") add("voice", "真的说出来了", 2);
    if (practice) add("practice", "跟读成功", 3);
    if (highlight && delta < 10) add("highlight", "高光表现", 10 - delta);
    const cap = inputSource === "sample" ? 4 : highlight ? 14 : 12;
    if (delta > cap) add("cap", "上限调整", cap - delta);
  }
  const lines = character.reactions[mood];
  const localComment =
    blocked ||
    (highlight
      ? practice
        ? "这遍顺多了，她眼睛都亮了"
        : "这句又自然又得体，她被你打动了"
      : (main?.[1] ??
        (is_natural
          ? "说得很自然，再加点人情味就更好"
          : "敢开口就很好，看看下面改好的说法")));
  const localReaction = practice
    ? character.practice
    : lines[users.length % lines.length];
  const choose = (model: string | undefined, local: string) =>
    !blocked && !practice && model && (is_natural || !praise.test(model))
      ? model
      : local;
  return {
    highlight,
    affinity_delta: delta,
    affinity_reasons: reasons,
    mood,
    emotion_score,
    emotion_tags,
    emotion_comment: highlight
      ? localComment
      : choose(modelEmotion?.emotion_comment, localComment),
    character_reaction_en: choose(
      modelEmotion?.character_reaction_en,
      localReaction,
    ),
  };
}

export function safetyScore(): Omit<
  Feedback,
  keyof import("./types").Learning
> {
  return {
    highlight: false,
    affinity_delta: 0,
    affinity_reasons: [],
    emotion_tags: [],
    emotion_score: 0,
    mood: "normal",
    emotion_comment: "请优先照顾自己的安全",
    character_reaction_en: "Your safety comes first.",
  };
}
