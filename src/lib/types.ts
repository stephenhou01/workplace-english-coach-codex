export type ScenarioId =
  "standup" | "client-followup" | "pushback" | "interview" | "free-talk";
export interface Scenario {
  id: ScenarioId;
  name: string;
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
export interface Feedback {
  mode: Mode;
  reply_en: string;
  reply_zh: string;
  corrected_en: string;
  is_natural: boolean;
  grammar_notes: string[];
  better_expressions: Expression[];
}
export interface Turn {
  text: string;
  feedback?: Feedback;
  error?: boolean;
}
