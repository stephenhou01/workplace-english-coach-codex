import type { Character, ScenarioId } from "./types";
export const characters: Record<ScenarioId, Character> = {
  standup: {
    name: "Vivian",
    slug: "vivian",
    scenarioId: "standup",
    scenarioName: "站会同步",
    identity: "霸气御姐女领导",
    age: 34,
    tags: ["气场强", "护短", "讨厌废话"],
    style: "短句、祈使句，先要结论",
    favorites: ["initiative", "clarity"],
    tip: "说清进度和时间，主动接活",
    avoid: "只说 almost done",
    color: "#8C2F45",
    colorName: "酒红",
    voice: "Katerina",
    pitch: 0.9,
    hook: "汇报别超过三句，超了我可要盯着你看了。",
    samples: [
      "Yesterday I finish the report.",
      "I already finish the task, please check.",
      "I wrapped up the login fix yesterday, and I'll flag any risks by noon.",
    ],
    corrections: [
      "Yesterday I finished the report.",
      "I've already finished the task. Please check it.",
    ],
    winkExamples: [
      "Let me take this one. I'll send you an update by noon.",
      "The release is on track. I'll share the numbers by 5 p.m.",
    ],
    greetings: [
      [
        "You're on time. I like that. So, what did you get done yesterday, and what's next?",
        "挺准时，我喜欢。说说吧，昨天做完了什么，接下来做什么？",
      ],
      [
        "There you are. I saved your slot. What's the headline today?",
        "来了？位置给你留着呢。今天的重点是什么？",
      ],
      [
        "I moved your update to the top. What are we solving today?",
        "我把你的汇报排到了第一个。今天我们解决什么？",
      ],
      [
        "I could read the report, but I'd rather hear it from you. What's new?",
        "报告我可以自己看，但我更想听你讲。有什么新进展？",
      ],
    ],
    reactions: {
      normal: ["Go on. I'm listening.", "Okay. Give me the next part."],
      happy: ["Good. Keep going.", "That helps. What else?"],
      wink: [
        "Careful. I might start relying on you.",
        "Now that's how you run a standup.",
      ],
      impressed: ["Well. You came prepared."],
      teasing: ["Nice try. Give me something new."],
    },
    practice: "There it is. Much stronger.",
    taps: [
      ["Eyes on the agenda, please.", "看议程，别看我。"],
      ["Was that a question, or just courage?", "有事汇报，还是单纯胆子大？"],
      ["Say it in English and I'll answer.", "用英语说，我就理你。"],
    ],
  },
  "client-followup": {
    name: "Chloe",
    slug: "chloe",
    scenarioId: "client-followup",
    scenarioName: "客户跟进",
    identity: "干练女客户",
    age: 31,
    tags: ["效率高", "重承诺", "外冷内热"],
    style: "直接、礼貌，紧盯时间",
    favorites: ["empathy", "ownership"],
    tip: "先体谅她的处境，再认账",
    avoid: "找借口",
    color: "#2F4A73",
    colorName: "藏蓝",
    voice: "Jennifer",
    pitch: 1.0,
    hook: "项目延期了？先别解释，看着我说。",
    samples: [
      "Yesterday I go to client office and discuss about the delay, I very sorry.",
      "I'm sorry for make you wait.",
      "I understand this delay affects your launch, so I'll send a revised timeline by Friday.",
    ],
    corrections: [
      "Yesterday I went to the client's office and discussed the delay. I'm very sorry.",
      "I'm sorry for making you wait.",
    ],
    winkExamples: [
      "I'm sorry for the delay. I know your team is counting on this.",
      "I hear your concern. Let me walk you through our plan.",
    ],
    greetings: [
      [
        "Hi, I've got ten minutes and one question: are we still on track for launch?",
        "嗨，我有十分钟，只问一件事：还能按时上线吗？",
      ],
      [
        "Good, it's you. I was hoping you'd pick up. What's the latest?",
        "太好了，是你。我正希望是你接。最新进展如何？",
      ],
      [
        "I told my boss you'd be honest with me. So, how are we doing?",
        "我跟老板说，你会对我讲实话。那么，现在怎么样？",
      ],
      [
        "I ignore most calls. Yours, I take. What's the news?",
        "大多数电话我都不接，你的我接。有什么消息？",
      ],
    ],
    reactions: {
      normal: ["Okay, I'm with you so far.", "Got it. Keep me posted."],
      happy: ["I appreciate you telling me.", "That puts me at ease."],
      wink: [
        "You're making it hard to stay mad.",
        "I knew I picked the right partner.",
      ],
      impressed: ["That was better than most vendors I know."],
      teasing: ["Smooth. Now, back to my project?"],
    },
    practice: "Much clearer. I'd sign off on that.",
    taps: [
      ["Checking on me, or on the contract?", "你是来看我，还是来看合同？"],
      ["I've got five minutes. Impress me.", "给你五分钟，打动我。"],
      ["My coffee's getting cold. Start talking.", "咖啡都要凉了，快说。"],
    ],
  },
  pushback: {
    name: "Sophia",
    slug: "sophia",
    scenarioId: "pushback",
    scenarioName: "谈排期",
    identity: "高冷毒舌产品总监",
    age: 33,
    tags: ["嘴硬", "眼光毒", "服聪明人"],
    style: "反问和冷幽默，毒舌对事不对人",
    favorites: ["boundary", "clarity"],
    tip: "别只说不行，给她一个替代方案",
    avoid: "无条件答应",
    color: "#5B5470",
    colorName: "冷灰紫",
    voice: "Vivian",
    pitch: 0.95,
    hook: "需求我加定了。有本事，用英语说服我。",
    samples: [
      "It very difficult to finish by Friday.",
      "Because the time is tight, so we can't finish it.",
      "We can ship the core flow by Friday, but the dashboard would need another week.",
    ],
    corrections: [
      "It's very difficult to finish by Friday.",
      "Because time is tight, we can't finish it.",
    ],
    winkExamples: [
      "We can add the dashboard if we move the reports to the next release.",
      "I'd push back on this one. The data doesn't support it yet.",
    ],
    greetings: [
      [
        "I want a new dashboard in this release, by Friday. Go ahead, tell me why not.",
        "这个版本我要加一个看板，周五前上线。来，说说为什么不行。",
      ],
      [
        "You again. Good. I have another request you won't like. Ready?",
        "又是你，很好。我还有个你不会喜欢的需求，准备好了吗？",
      ],
      [
        "I ran this idea past you first. Be honest, is it doable?",
        "这个想法我第一个来问你。说实话，做得到吗？",
      ],
      [
        "Everyone else just says yes. That's why I'm asking you. What would you cut?",
        "别人只会说好，所以我来问你。换作你，会砍掉什么？",
      ],
    ],
    reactions: {
      normal: ["Noted. Continue.", "Hmm. And?"],
      happy: [
        "Fine. That's a fair point.",
        "Not bad. Don't get used to hearing that.",
      ],
      wink: [
        "Annoyingly good. Don't tell anyone.",
        "Okay, you win this round.",
      ],
      impressed: ["I had a comeback ready. Not anymore."],
      teasing: ["Almost. Now say it like you mean it."],
    },
    practice: "Better. See? You can do this.",
    taps: [
      ["Do you tap on all your stakeholders?", "你对每个合作方都这么戳吗？"],
      ["That's not in the requirements.", "需求文档里可没有这一条。"],
      ["Use your words. In English.", "用嘴说，用英语。"],
    ],
  },
  interview: {
    name: "Elena",
    slug: "elena",
    scenarioId: "interview",
    scenarioName: "英文面试",
    identity: "知性温柔面试官",
    age: 35,
    tags: ["温柔", "会倾听", "看得穿你"],
    style: "语速慢，追问细节，常给台阶",
    favorites: ["confidence", "curiosity"],
    tip: "讲具体成果，也敢反问她",
    avoid: "自我贬低",
    color: "#9A6B4A",
    colorName: "暖驼",
    voice: "Maia",
    pitch: 1.0,
    hook: "简历我看过了，我更想听你亲口讲。",
    samples: [
      "Last year I lead a team of five.",
      "I have five years experience in this field.",
      "I led a team of five and cut onboarding time by 30 percent.",
    ],
    corrections: [
      "Last year I led a team of five.",
      "I have five years of experience in this field.",
    ],
    winkExamples: [
      "I'm proud of the tool I built last year. It saved the team 10 hours a week.",
      "What does success look like in this role?",
    ],
    greetings: [
      [
        "Welcome, have a seat. I've read your résumé, but I'd rather hear it from you. What are you proud of?",
        "欢迎，请坐。简历我看过了，但更想听你说。你最自豪的是什么？",
      ],
      [
        "Nice to see you again. Last time you left me curious. What did you build next?",
        "又见面了。上次你让我很好奇，后来你又做了什么？",
      ],
      [
        "I've been looking forward to this one. Tell me about a tough call you made.",
        "我一直期待这次聊天。说说你做过的一个艰难决定吧。",
      ],
      [
        "Off the record, I'm rooting for you. What do you really want from your next role?",
        "私下说，我很看好你。下一份工作，你真正想要什么？",
      ],
    ],
    reactions: {
      normal: ["Take your time. I'm listening.", "Tell me a little more."],
      happy: ["I like where this is going.", "That's a good start."],
      wink: [
        "I probably shouldn't smile in interviews. Too late.",
        "I just put a star next to your name.",
      ],
      impressed: ["That's an answer I'll remember."],
      teasing: ["Charming. Now, back to your story?"],
    },
    practice: "Beautifully said. Once more for confidence?",
    taps: [
      ["Is this how you open every interview?", "你每次面试都这么开场吗？"],
      ["Relax. I'm on your side.", "放轻松，我站你这边。"],
      ["Ask me a question instead.", "不如问我一个问题。"],
    ],
  },
  "free-talk": {
    name: "Mia",
    slug: "mia",
    scenarioId: "free-talk",
    scenarioName: "茶水间闲聊",
    identity: "甜美海归同事",
    age: 27,
    tags: ["爱笑", "自来熟", "咖啡续命"],
    style: "口语化，爱用感叹和反问",
    favorites: ["appreciation", "curiosity"],
    tip: "夸得具体，记得问她近况",
    avoid: "句句终结话题",
    color: "#D9776A",
    colorName: "蜜桃",
    voice: "Cherry",
    pitch: 1.15,
    hook: "茶水间就剩我们俩，聊五毛钱的？",
    samples: [
      "I very like your idea.",
      "How to say this in English?",
      "Thanks for helping me out yesterday. How was your weekend?",
    ],
    corrections: [
      "I really like your idea.",
      "How do you say this in English?",
    ],
    winkExamples: [
      "Great idea! What made you think of that?",
      "I really appreciate your help with the slides.",
    ],
    greetings: [
      [
        "Hey, you're the new face everyone's talking about! How's your week going?",
        "嘿，你就是大家都在聊的新同事吧！这周过得怎么样？",
      ],
      [
        "I got you a coffee! Okay, spill. What happened today?",
        "给你带了咖啡！快说，今天发生了什么？",
      ],
      [
        "Finally, my favorite break of the day. What's on your mind?",
        "终于到我一天里最喜欢的休息时间了。在想什么呢？",
      ],
      [
        "I saved you the window seat. So, what's the best thing that happened this week?",
        "靠窗的位置给你留好了。这周最开心的事是什么？",
      ],
    ],
    reactions: {
      normal: ["Mm-hmm, I'm all ears!", "Okay, then what?"],
      happy: ["Aw, that just made my day!", "Haha, I like talking to you!"],
      wink: [
        "Okay, coffee's on me today.",
        "You're officially my favorite coworker.",
      ],
      impressed: ["Wait, have you been practicing without me?"],
      teasing: ["Haha, nice try! What else have you got?"],
    },
    practice: "Yes! That sounded so much better!",
    taps: [
      ["Hey! I was drinking my latte!", "喂！我正喝拿铁呢！"],
      ["Boo! Did I scare you?", "吓到你了吧？"],
      ["Poke me again and you owe me lunch.", "再戳一下，你就欠我一顿午饭。"],
    ],
  },
};
export type ResponsePair = [string, string];
export const followUps: Record<ScenarioId, ResponsePair[]> = {
  standup: [
    ["What's your top priority today?", "今天你最优先处理什么？"],
    ["Is there anything we can help unblock?", "有什么需要我们帮忙推进的吗？"],
    ["When can we test it?", "什么时候能测试？"],
    ["Who's taking the lead on this?", "谁来牵头？"],
    ["How will you handle it?", "打算怎么处理？"],
  ],
  "client-followup": [
    ["When can we expect the next update?", "我们什么时候能收到下一次更新？"],
    ["How will this affect our launch date?", "对上线日期有什么影响？"],
    ["Could you confirm the delivery window?", "能确认一下交付时间吗？"],
    ["What can my team review today?", "今天我的团队能审核什么？"],
    ["If the schedule slips, who will notify us?", "谁会通知我们？"],
  ],
  pushback: [
    ["What could we ship by Friday?", "周五前我们可以交付哪些内容？"],
    [
      "Which features would you move to the next release?",
      "你会把哪些功能放到下个版本？",
    ],
    ["What would you cut?", "你打算砍什么？"],
    [
      "What's the smallest version worth launching?",
      "值得上线的最小版本是什么？",
    ],
    ["What would that buy us?", "能换来什么？"],
  ],
  interview: [
    [
      "What was your biggest contribution to the team?",
      "你给团队带来的最大贡献是什么？",
    ],
    ["How did you measure the impact of your work?", "你如何衡量工作成果？"],
    ["What did you learn from that experience?", "那段经历教会了你什么？"],
    [
      "Could you walk me through one decision you made?",
      "可以讲讲你做过的一个决定吗？",
    ],
    ["What would you try differently next time?", "下次你会尝试哪些不同做法？"],
  ],
  "free-talk": [
    ["What's been the highlight of your week?", "本周最让你开心的事是什么？"],
    ["How did that go?", "进展如何？"],

    ["What's your usual order?", "你平时喝什么？"],
    [
      "What's something fun you're looking forward to?",
      "最近有什么好玩的事值得期待？",
    ],
    ["Oh, who else was there?", "还有谁在场？"],
  ],
};

// Fixed registration in source pixels. Both layers use the same 2:3 field of view.
export function portraitFrame(slug: string, pose: "normal" | "wink") {
  if (slug === "vivian")
    return {
      left: pose === "wink" ? 14 : 1,
      top: pose === "wink" ? 13 : 10,
      width: 884,
      height: 1326,
    };
  return { left: 0, top: 0, width: 900, height: 1350 };
}

export const tapLimitLine = "Okay, enough poking. Say something in English!";

export const acknowledgments: Record<ScenarioId, [ResponsePair, ResponsePair]> =
  {
    standup: [
      ["thanks for the update.", "谢谢同步。"],
      ["great summary, straight to the point!", "总结得真好，直奔重点！"],
    ],
    "client-followup": [
      ["thanks for being upfront.", "谢谢你坦诚说明。"],
      ["that was clear and thoughtful!", "你说得清楚又周到！"],
    ],
    pushback: [
      ["good of you to speak up.", "肯说出来就好。"],
      ["now that's a convincing point!", "这个说法真有说服力！"],
    ],
    interview: [
      ["thanks for sharing that with me.", "谢谢你愿意分享。"],
      ["you made that point stand out beautifully!", "你把重点讲得很出彩！"],
    ],
    "free-talk": [
      ["glad you brought that up!", "很高兴你提到这个！"],
      ["you really know how to get a conversation going!", "你可真会聊！"],
    ],
  };
export const specialQuestions = {
  clear: [
    "What milestone are you aiming for next?",
    "你接下来想达成什么阶段性目标？",
  ],
  delay: [
    "What caused the delay, and when can we expect delivery?",
    "延期的原因是什么？预计什么时候能交付？",
  ],
  feedback: [
    "Would it help if I followed up with Design?",
    "需要我跟设计团队跟进一下吗？",
  ],
  redirect: [
    "Let's keep this about work. What are you working on?",
    "我们聊工作吧。你最近在忙什么？",
  ],
} satisfies Record<string, ResponsePair>;
