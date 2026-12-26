import type { Scenario } from "./types";

export const scenarios: Scenario[] = [
  {
    id: "standup",
    name: "站会同步",
    title: "Daily Standup",
    role: "Tech Lead",
    description: "向团队简短同步昨天的进展、今天的计划与阻塞项",
    opening:
      "Morning! Let's kick off our standup. What did you work on yesterday, and what's on your plate today?",
    hint: "早上好！我们来开个站会吧。你昨天做了什么，今天有哪些安排？",
    samples: [
      "Yesterday I finish the report.",
      "I have a meeting in tomorrow.",
      "I'm still waiting for feedback from the design team.",
    ],
  },
  {
    id: "client-followup",
    name: "客户需求跟进",
    title: "Client Follow-up",
    role: "Client Stakeholder",
    description: "向客户汇报进度、解释延期或确认需求细节",
    opening:
      "Thanks for joining. Could you give me an update on the rollout and flag any changes to the timeline?",
    hint: "谢谢你来参会。能同步一下上线进度和时间表的变化吗？",
    samples: [
      "Yesterday I go to client office and discuss about the delay, I very sorry.",
      "Can we discuss about the scope?",
      "I'll send the revised timeline by Friday.",
    ],
  },
  {
    id: "pushback",
    name: "委婉申请延期",
    title: "Pushback on Timeline",
    role: "Product Director",
    description: "面对临时加需求，协商优先级与交付时间",
    opening:
      "We'd like to add a dashboard to this release. Can you still deliver everything by Friday?",
    hint: "我们想在这次发布中加一个看板。周五前还能全部交付吗？",
    samples: [
      "It very difficult to finish by Friday.",
      "We can able to deliver next week.",
      "Could we move the deadline to Monday?",
    ],
  },
  {
    id: "interview",
    name: "面试自我介绍",
    title: "Interview Self-Intro",
    role: "Hiring Manager",
    description: "用英文介绍职业背景，突出你的核心项目与贡献",
    opening:
      "Welcome! Could you tell me a little about yourself and a project you're particularly proud of?",
    hint: "欢迎你！能简单介绍一下自己，以及一个你特别自豪的项目吗？",
    samples: [
      "I am product manager.",
      "Last year I lead a team of five.",
      "I specialize in building tools for remote teams.",
    ],
  },
  {
    id: "free-talk",
    name: "职场自由聊",
    title: "Free Talk",
    role: "International Teammate",
    description: "从茶水间闲聊到一对一交流，练习自然开口",
    opening: "Hey, good to see you! How's your week going so far?",
    hint: "嗨，很高兴见到你！这周过得怎么样？",
    samples: [
      "I very busy today.",
      "Yesterday I meet the new team.",
      "It's been a busy but rewarding week.",
    ],
  },
];
