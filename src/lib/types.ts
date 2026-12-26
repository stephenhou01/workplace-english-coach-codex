export type ScenarioId =
  "standup" | "client-followup" | "pushback" | "interview" | "free-talk";
export interface Scenario {
  id: ScenarioId;
  name: string;
  defaultCharacter: CharacterId;
  title: string;
  description: string;
  role: string;
  opening: string;
  hint: string;
  samples: [string, string, string];
}
export type Mode = "live" | "demo";
export interface Message {
  role: "assistant" | "user";
  text: string;
}
export interface Expression {
  text: string;
  tone: "更委婉" | "更简洁" | "更专业";
  zh_hint: string;
}
export interface Learning {
  mode: Mode;
  reply_en: string;
  reply_zh: string;
  corrected_en: string;
  is_natural: boolean;
  grammar_notes: string[];
  better_expressions: Expression[];
}
export interface Turn {
  id: string;
  at: number;
  source: InputSource;
  appliedAffinity: number;
  text: string;
  feedback?: Feedback;
  error?: boolean;
}
export const moods = [
  "normal",
  "happy",
  "wink",
  "impressed",
  "teasing",
] as const;
export type Mood = (typeof moods)[number];
export const tags = [
  "ownership",
  "empathy",
  "appreciation",
  "clarity",
  "initiative",
  "boundary",
  "curiosity",
  "confidence",
] as const;
export type EmotionTag = (typeof tags)[number];
export type InputSource = "voice" | "sample" | "text";
export type Level = 1 | 2 | 3 | 4;
export const reasonCodes = [
  "speak",
  "natural",
  "emotion",
  "voice",
  "practice",
  "highlight",
  "cap",
] as const;
export interface AffinityReason {
  code: (typeof reasonCodes)[number];
  label: string;
  points: number;
}
export interface Emotion {
  emotion_tags: EmotionTag[];
  emotion_comment: string;
  character_reaction_en: string;
}
export interface Feedback extends Learning, Emotion {
  highlight: boolean;
  affinity_delta: number;
  affinity_reasons: AffinityReason[];
  mood: Mood;
  emotion_score: number;
}
type Pair = [string, string];
export type CharacterId =
  | "vivian"
  | "harper"
  | "quinn"
  | "nora"
  | "chloe"
  | "ivy"
  | "luna"
  | "rita"
  | "sophia"
  | "renee"
  | "blair"
  | "daisy"
  | "elena"
  | "victoria"
  | "june"
  | "mira"
  | "mia"
  | "claire"
  | "yuki"
  | "stella";
export interface Character {
  id: CharacterId;
  defaultMood: "normal" | "teasing";
  followUps: Pair[];
  acknowledgments: [Pair, Pair];
  name: string;
  slug: CharacterId;
  scenarioId: ScenarioId;
  scenarioName: string;
  identity: string;
  age: number;
  tags: [string, string, string];
  style: string;
  favorites: [EmotionTag, EmotionTag];
  tip: string;
  avoid: string;
  color: string;
  colorName: string;
  voice: string;
  pitch: number;
  hook: string;
  samples: Scenario["samples"];
  corrections: Pair;
  winkExamples: Pair;
  greetings: [Pair, Pair, Pair, Pair];
  reactions: Record<Mood, string[]>;
  practice: string;
  taps: [Pair, Pair, Pair];
}
export interface Progress {
  v: 3;
  adult: boolean | null;
  focusMode: boolean;
  last?: ScenarioId;
  practiceDays: string[];
  characters: Partial<
    Record<
      ScenarioId,
      {
        xp: number;
        today: { date: string; gained: number };
        celebratedLevel: Level;
        turns: Turn[];
      }
    >
  >;
}
