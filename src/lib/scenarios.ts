import type { Scenario } from "./types";

import { defaultCharacters as characters } from "./characters";
const definitions: Pick<Scenario, "id" | "title" | "role" | "description">[] = [
  {
    id: "standup",
    title: "Daily Standup",
    role: "Tech Lead",
    description: "向团队简短同步昨天的进展、今天的计划与阻塞项",
  },
  {
    id: "client-followup",
    title: "Client Follow-up",
    role: "Client Stakeholder",
    description: "向客户汇报进度、解释延期或确认需求细节",
  },
  {
    id: "pushback",
    title: "Pushback on Timeline",
    role: "Product Director",
    description: "面对临时加需求，协商优先级与交付时间",
  },
  {
    id: "interview",
    title: "Interview Self-Intro",
    role: "Hiring Manager",
    description: "用英文介绍职业背景，突出你的核心项目与贡献",
  },
  {
    id: "free-talk",
    title: "Free Talk",
    role: "International Teammate",
    description: "从茶水间闲聊到一对一交流，练习自然开口",
  },
];

export const scenarios: Scenario[] = definitions.map((s) => {
  const { scenarioName: name, greetings, samples } = characters[s.id];
  const [opening, hint] = greetings[0];
  return {
    ...s,
    defaultCharacter: characters[s.id].slug,
    name,
    opening,
    hint,
    samples,
  };
});
