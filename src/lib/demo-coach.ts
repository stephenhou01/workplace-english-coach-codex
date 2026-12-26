import {
  characters,
  resolveCharacter,
  specialQuestions,
  type ResponsePair,
} from "./characters";
import { normalize, flirt, score } from "./affinity";
import type {
  Expression,
  Feedback,
  ScenarioId,
  InputSource,
  Message,
} from "./types";
const lineKey = (text: string) =>
  normalize(text).replace(/\b([ap]) m\b/g, "$1m");
const naturalLines = new Map(
  [
    "I'm still waiting for feedback from the design team.",
    "I'll send the revised timeline by Friday.",
    "Could we move the deadline to Monday?",
    "I specialize in building tools for remote teams.",
    "It's been a busy but rewarding week.",
    ...Object.values(characters).flatMap((c) => [
      c.samples[2],
      ...c.corrections,
      ...c.winkExamples,
    ]),
  ].map((line) => [lineKey(line), line]),
);

const past: Record<string, string> = {
  go: "went",
  discuss: "discussed",
  meet: "met",
  tell: "told",
  send: "sent",
  make: "made",
  have: "had",
  do: "did",
  finish: "finished",
  complete: "completed",
  talk: "talked",
  visit: "visited",
  work: "worked",
  get: "got",
  write: "wrote",
  see: "saw",
  take: "took",
  come: "came",
  start: "started",
  give: "gave",
  lead: "led",
  build: "built",
  say: "said",
  return: "returned",
  repeat: "repeated",
  receive: "received",
  call: "called",
  ask: "asked",
  join: "joined",
  deliver: "delivered",
  fix: "fixed",
  update: "updated",
  review: "reviewed",
  prepare: "prepared",
  check: "checked",
  spend: "spent",
  run: "ran",
  find: "found",
  report: "reported",
  present: "presented",
  share: "shared",
  plan: "planned",
  need: "needed",
  buy: "bought",
  leave: "left",
  attend: "attended",
  put: "put",
  speak: "spoke",
  submit: "submitted",
  decide: "decided",
  change: "changed",
  explain: "explained",
  solve: "solved",
  try: "tried",
  test: "tested",
  pay: "paid",
  bring: "brought",
  eat: "ate",
  think: "thought",
  know: "knew",
  agree: "agreed",
  want: "wanted",
  like: "liked",
  manage: "managed",
  create: "created",
  help: "helped",
  move: "moved",
  close: "closed",
  confirm: "confirmed",
  schedule: "scheduled",
  launch: "launched",
  miss: "missed",
  arrange: "arranged",
  design: "designed",
};
const pastTime =
  /\b(yesterday|last (?:week|month|year|night|quarter|friday|monday)|ago)\b/i;
const verbs = Object.keys(past).join("|");
const subject =
  "(?:I|we|you|they|he|she|it|(?:my|the|our) (?:team|client|manager))";
function thirdPerson(word: string) {
  if (word === "have") return "has";
  if (/[^aeiou]y$/.test(word)) return word.slice(0, -1) + "ies";
  return word + (/(o|s|ch|x|sh)$/.test(word) ? "es" : "s");
}
const singularForms = Object.fromEntries(
  Object.keys(past).map((word) => [thirdPerson(word), word]),
);
const pluralPredicate = new RegExp(
  "\\b(I|we|you|they) (" + Object.keys(singularForms).join("|") + ")\\b",
  "gi",
);
const predicate = new RegExp(
  `(\\b${subject}\\s+(?:(?:also|already|just|finally)\\s+)?|\\b(?:and|then|but)\\s+|,\\s*)(${verbs}|am|is|are|has|does|don't|doesn't|${Object.keys(singularForms).join("|")})\\b`,
  "gi",
);
const irregular: Record<string, string> = {
  am: "was",
  is: "was",
  are: "were",
  has: "had",
  does: "did",
  "don't": "didn't",
  "doesn't": "didn't",
  goes: "went",
  works: "worked",
  meets: "met",
  sends: "sent",
};
const rules: [RegExp, string, string][] = [
  [
    /,\s*please check\.?$/i,
    ". Please check it.",
    "check 后面要带上对象，说 Please check it；两句话用句号断开。",
  ],
  [
    /\b(\d+|two|three|four|five|six|seven|eight|nine|ten) years experience\b/gi,
    "$1 years of experience",
    "说「几年经验」要加 of。",
  ],
  [
    /^how to say\b/i,
    "How do you say",
    "How to… 不能单独成问句，用 How do you say…?",
  ],
  [
    /\bthe time is (tight|limited)\b/gi,
    "time is $1",
    "泛指时间紧，time 前不加 the。",
  ],
  [
    /\b(discuss(?:ed|es|ing)?) about\b/gi,
    "$1",
    "discuss 后直接接讨论的内容，省去 about。",
  ],
  [
    /\b(return(?:ed|s|ing)?) back\b/gi,
    "$1",
    "return 已有返回的意思，去掉 back 更利落。",
  ],
  [
    /\b(repeat(?:ed|s|ing)?) again\b/gi,
    "$1",
    "repeat 就是再说一次，不用再加 again。",
  ],
  [
    /\b(?:in|on|at) (tomorrow|yesterday|today)\b/gi,
    "$1",
    "这类时间副词可以直接使用，前面不用介词。",
  ],
  [
    /\b(?:can ?not|can't) (?:be )?able to\b/gi,
    "won't be able to",
    "can 和 be able to 不能连用，表达「无法」可直接用 won't be able to 或 can't。",
  ],
  [
    /\bcan (?:be )?able to\b/gi,
    "can",
    "can 和 be able to 不能连用，表达「能够」可直接用 can。",
  ],
  [
    /\baccording to my opinion\b,?/gi,
    "in my opinion,",
    "表达自己的观点用 In my opinion 更自然。",
  ],
  [
    /\bbecause ([^.!?]+?),?\s+so\s+(?!much\b|many\b|that\b|far\b)/gi,
    "because $1, ",
    "because 已引出原因，主句直接说结果，省去 so。",
  ],
  [
    /\balthough ([^.!?]+?)\s+but\s+/gi,
    "although $1 ",
    "although 已表示让步，不需要再加 but。",
  ],
  [
    /\b(to|at|from|in|visit(?:ed)?) (?:the )?client(?:'s)? office\b/gi,
    "$1 the client's office",
    "客户的办公室用 the client's office，注意冠词和所有格。",
  ],
  [
    /\b(?<!forward )(to|at|in) (office|meeting|airport)\b/gi,
    "$1 the $2",
    "指具体地点或会议时，在名词前加 the。",
  ],
  [
    /\b(meet|met|call|called|with|to|tell|told) client\b/gi,
    "$1 the client",
    "特指这位客户时用 the client。",
  ],
  [
    /\b(I am|I'm|as) ((?:product |project |software |sales |marketing )?(?:manager|developer|designer|consultant|team lead))\b/gi,
    "$1 a $2",
    "单数职业名称前加 a。",
  ],
  [
    /\b(I am|I'm|as) ((?:software|data) engineer)\b/gi,
    "$1 a $2",
    "单数职位前记得加 a。",
  ],
  [
    /\b(I am|I'm|as) engineer\b/gi,
    "$1 an engineer",
    "engineer 以元音音素开头，前面用 an。",
  ],
  [
    /\bthere (?:have|has) (a |an |one |no problem\b|some time\b)/gi,
    "there is $1",
    "表示有一个事物，用 there is。",
  ],
  [/\bthere (?:have|has)\b/gi, "there are", "表示有多个事物，用 there are。"],
  [
    /\b(the|my|our) (team|client|manager) are\b/gi,
    "$1 $2 is",
    "把团队或客户当作一个整体时，用 is。",
  ],
  [/\b(we|they|you) was\b/gi, "$1 were", "复数主语或 you 搭配 were。"],
  [
    /\b(?<!if )(he|she|it|I) were\b/gi,
    "$1 was",
    "描述过去的事实，单数主语用 was。",
  ],
  [
    /\b(he|she|it) (?:dont|don't)\b/gi,
    "$1 doesn't",
    "第三人称单数的否定用 doesn't。",
  ],
  [/\b(I|we|they|you) doesn't\b/gi, "$1 don't", "这里的主语要搭配 don't。"],
  [/\bI (?:is|are)\b/gi, "I am", "主语 I 要和 am 搭配。"],
  [/\b(we|they|you) (?:is|am)\b/gi, "$1 are", "这里的主语要搭配 are。"],
  [/\b(he|she|it) (?:are|am)\b/gi, "$1 is", "第三人称单数用 is。"],
  [
    /\bI(?: am|'m)? very like\b/gi,
    "I really like",
    "修饰 like 用 really 更自然。",
  ],
  [
    /\bI(?: am|'m) agree\b/gi,
    "I agree",
    "agree 本身是动词，可以直接跟在 I 后面。",
  ],

  [
    /\b(finish(?:ed)?|complete(?:d)?|submit(?:ted)?|send|sent|review(?:ed)?) (report|project|task|proposal)\b/gi,
    "$1 the $2",
    "特指工作中的这份材料或任务时，补上 the。",
  ],
  [
    /\b(have|had|has) (meeting|question|problem|call)\b/gi,
    "$1 a $2",
    "单数可数名词前需要限定词，这里加 a。",
  ],
  [
    /\b(have|has) (?:already )?finish\b/gi,
    "$1 finished",
    "完成时用 have 或 has 加过去分词 finished。",
  ],
  [
    /\blook forward to (meet|hear|see|work)\b/gi,
    "look forward to $1ing",
    "look forward to 后用动词的 -ing 形式。",
  ],
];

const introduction =
  /^(?:I'm|I am) (an engineer|a (?:senior |software |product |project |data )?(?:developer|manager|designer|consultant)|a (?:senior |software |data )engineer)(?: with (\d+|two|three|four|five|six|seven|eight|nine|ten) years of experience)?[.!]$/i;
const lookingForward =
  /^I look forward to (meeting|working with|hearing from) you[.!]$/i;

// Recognize complete workplace phrases, not just a lack of detected mistakes.
const naturalPatterns = [
  introduction,
  lookingForward,
  /^(?:Thank you|Sounds good|I'm happy to help|I agree)[.!]$/i,
  /^(?:I|We)(?:'ll| will) follow up with (?:the client|you|the team) (?:tomorrow|next week|on Monday)[.!]$/i,
  /^(?:I|We) (?:can|can't|won't be able to) deliver (?:next week|by Friday)\.$/i,
  /^Could we (?:move|push back) the deadline to (?:Monday|Tuesday|Wednesday|Thursday|Friday)\?$/i,
  /^(?:Can|Could) we discuss the scope\?$/i,
  /^(?:I|We)(?:'ll| will) (?:send|share|review|finish|complete|deliver|update) (?:the|my|our|a) [\w -]+[.!]$/i,
  /^(?:Could|Would|Can) you (?:please )?(?:send|share|review|check|confirm|clarify|explain|update) (?:me )?(?:the|my|our|this|your) [\w -]+\?$/i,
  /^(?:No blockers(?: so far)?|I (?:have no|don't have any) blockers(?: today)?)[.!]$/i,
];

function rewriteUpdate(text: string): Expression[] | undefined {
  const update = text.match(
    /^(?:Yesterday,? I (?:finished|completed|wrapped up) (.+?)|I (?:finished|completed|wrapped up) (.+?) yesterday)(?:(?:,? and |\. )today,? I(?:'ll| will) (?:start|begin|work on) (.+?))?\.( No blockers(?: so far)?\.)?$/i,
  );
  if (!update) return;
  const done = update[1] ?? update[2];
  const next = update[3];
  const clear = update[4];
  if (
    ![done, next].every(
      (task) => !task || /^(?:the|my|our|a|an) [\w -]+$/i.test(task),
    )
  )
    return;
  const formal = /completed/i.test(text) ? "finished" : "completed";
  const concise = /wrapped up/i.test(text) ? "finalized" : "wrapped up";
  return [
    {
      text: `I ${formal} ${done} yesterday.${next ? ` Today, I'll focus on ${next}.` : ""}${clear ? " Nothing is blocking progress at the moment." : ""}`,
      tone: "更专业",
      zh_hint: "先交代已完成的工作，再同步当前进展",
    },
    {
      text: `I ${concise} ${done} yesterday.${next ? ` Today: ${next}.` : ""}${clear ? " No blockers." : ""}`,
      tone: "更简洁",
      zh_hint: "用一句话简短说明任务已收尾",
    },
    ...(next
      ? [
          {
            text: `I finished ${done} yesterday. I'm planning to tackle ${next} today.${clear ? " I don't see any blockers so far." : ""}`,
            tone: "更委婉" as const,
            zh_hint: "用 I'm planning to 说明计划，给调整留出空间",
          },
        ]
      : []),
  ];
}

export function correct(input: string, { spoken = false } = {}) {
  const original = input.trim();
  const needsWritingNote =
    /^[a-z]|\bi\b/.test(original) || !/[.!?]$/.test(original);
  const tenseChanges = new Set<string>();
  const notes = new Set<string>();
  let text = input
    .trim()
    .replaceAll("’", "'")
    .replace(/\s+/g, " ")
    .replaceAll("，", ", ")
    .replaceAll("。", ".");
  const known = naturalLines.get(lineKey(text));
  if (known && (spoken || !needsWritingNote)) text = known;
  text = text.replace(/[^.!?]+/g, (part) => {
    if (/\b(?:yesterday|last|ago)\b/i.test(part)) return part;
    return part.replace(/\bI already finish\b/gi, () => {
      notes.add(
        "already 说「已经做完」，搭配现在完成时：I've already finished。",
      );
      return "I've already finished";
    });
  });
  const gerunds: Record<string, string> = {
    make: "making",
    keep: "keeping",
    be: "being",
    cause: "causing",
    miss: "missing",
    delay: "delaying",
    bother: "bothering",
  };
  text = text.replace(
    /\b(sorry for) (make|keep|be|cause|miss|delay|bother)\b/gi,
    (_, prefix: string, verb: string) => {
      notes.add("介词 for 后面用动词的 -ing 形式。");
      return prefix + " " + gerunds[verb.toLowerCase()];
    },
  );
  for (const [pattern, replacement, note] of rules) {
    const next = text.replace(pattern, replacement);
    if (next === text) continue;
    notes.add(note);
    text = next;
  }
  const base: Record<string, string> = {
    went: "go",
    goes: "go",
    finished: "finish",
    sent: "send",
    has: "have",
    discussed: "discuss",
    works: "work",
  };
  text = text.replace(
    /\b(can|will|could|did|didn't|doesn't) (went|goes|finished|sent|has|discussed|works)\b/gi,
    (_, aux: string, v: string) => {
      notes.add("助动词后用动词原形。");
      return aux + " " + base[v.toLowerCase()];
    },
  );
  text = text.replace(
    /\b(I|it|he|she|we|you|they) (very\b|really (?:sorry|busy)|sorry|busy|ready|happy|afraid|late)\b/gi,
    (_, who: string, adj: string) => {
      const short = /^i$/i.test(who)
        ? "I'm"
        : who + (/we|you|they/i.test(who) ? "'re" : "'s");
      notes.add(`形容词前补上 be 动词，试试说 ${short} ${adj}…`);
      return short + " " + adj;
    },
  );
  text = text.replace(/,\s*(?=I'm (?:very |really )?sorry\b)/gi, ". ");
  text = text
    .split(/(?<=[.!?])\s+|(?=\b(?:and |but )?(?:today|tomorrow|next week)\b)/i)
    .map((part) => {
      if (!pastTime.test(part)) {
        return part
          .replace(pluralPredicate, (_, who: string, v: string) => {
            const word = singularForms[v.toLowerCase()];
            notes.add(`主语 ${who} 后用动词原形，${v} → ${word}。`);
            return who + " " + word;
          })
          .replace(
            new RegExp(
              `\\b(he|she|it|(?:my|our|the) (?:team|client|manager)) (${verbs})\\b`,
              "gi",
            ),
            (_, who: string, v: string) => {
              const word = v.toLowerCase();
              const third = thirdPerson(word);
              notes.add(`第三人称单数要变形，${word} → ${third}。`);
              return who + " " + third;
            },
          );
      }
      return part.replace(
        predicate,
        (match: string, prefix: string, v: string, index: number) => {
          if (
            /^(and|then|but|,)/i.test(prefix) &&
            /\b(to|will|can|didn't|did) \w+\s*$/i.test(part.slice(0, index))
          )
            return match;
          const word = v.toLowerCase();
          const form =
            past[word] ?? irregular[word] ?? past[singularForms[word]];
          if (form !== v) tenseChanges.add(`${v} → ${form}`);
          return prefix + form;
        },
      );
    })
    .join(" ")
    .replace(/ +/g, " ")
    .trim();
  if (tenseChanges.size)
    notes.add(`描述过去发生的事需用过去式：${[...tenseChanges].join("、")}。`);
  const grammarChanged = notes.size > 0;
  text = text
    .replace(/\bi\b/g, "I")
    .replace(/(^|[.!?]\s+)[a-z]/g, (s) => s.toUpperCase());
  if (!/[.!?]$/.test(text))
    text += /^(can|could|would|do|did|how|why|when|what|is|are)\b/i.test(text)
      ? "?"
      : ".";
  if (!spoken && needsWritingNote)
    notes.add("书写时注意句首和 I 大写，句末加上标点。");
  const natural =
    !notes.size &&
    (!!known ||
      !!rewriteUpdate(text) ||
      naturalPatterns.some((pattern) => pattern.test(text)));
  if (!notes.size)
    notes.add(
      natural
        ? "语法准确、表达清晰，可以直接在职场中使用！下方为你准备了不同语气的进阶表达。"
        : "演示模式暂未找到明确的修改点。可以再补充具体时间或下一步行动。",
    );
  return {
    grammarChanged,
    corrected_en: text,
    is_natural: natural,
    grammar_notes: [...notes],
  };
}

type Suggestion = [RegExp, string, string, string, string];
const suggestions: Suggestion[] = [
  [
    /client's office.*delay/i,
    "I met with the client yesterday to go over the delay. My apologies.",
    "go over 表示一起梳理细节",
    "I'm sorry for the delay. I visited the client yesterday to talk it through.",
    "先道歉，再说已采取的行动",
  ],
  [
    /^Thank you[.!]$/i,
    "I appreciate your help.",
    "明确感谢对方的帮助",
    "Thanks!",
    "适合同事间快速回应",
  ],
  [
    /^(?:Sounds good|I agree)[.!]$/i,
    "That works for me.",
    "确认方案可行",
    "I'm on board.",
    "口语中表示赞同",
  ],
  [
    /^I'm happy to help[.!]$/i,
    "I'd be glad to lend a hand.",
    "主动提供帮助",
    "Count me in.",
    "简短表达愿意参与",
  ],
  [
    /^(?:No blockers|I (?:have no|don't have any) blockers)/i,
    "Nothing is holding up my work at the moment.",
    "说明进度未受影响",
    "All clear on my end.",
    "一句话报平安",
  ],
  [
    /meeting tomorrow/i,
    "I'm scheduled for a meeting tomorrow.",
    "用 scheduled 强调已有安排",
    "I've got a meeting tomorrow.",
    "适合口头快速同步",
  ],
  [
    /waiting for feedback from the design/i,
    "Design feedback is still pending.",
    "直接点出待办项",
    "I'm waiting to hear back from Design.",
    "hear back 表示等对方回复",
  ],
  [
    /discuss the scope/i,
    "Could we go over the project scope?",
    "用 could 邀请对方一起讨论",
    "Can we align on scope?",
    "align on 表示达成一致",
  ],
  [
    /revised timeline by Friday/i,
    "I'll share the updated schedule by Friday.",
    "share 比 send 更有协作感",
    "You'll have the new timeline by Friday.",
    "从对方收到信息的角度表达",
  ],
  [
    /difficult to finish by Friday/i,
    "Meeting Friday's deadline will be a challenge.",
    "客观说明时间压力",
    "Friday might be a stretch.",
    "用 might 缓和语气",
  ],
  [
    /led a team of five/i,
    "I managed a five-person team last year.",
    "突出团队规模",
    "Last year, I headed up a team of five.",
    "head up 表示带领团队",
  ],
  [
    /tools for remote teams/i,
    "My focus is on developing tools for distributed teams.",
    "突出专业方向",
    "I build tools for remote teams.",
    "主动语态更直接",
  ],
  [
    /busy today/i,
    "I've got a lot on my plate today.",
    "用地道口语说明工作量",
    "My day's packed.",
    "适合熟人闲聊",
  ],
  [
    /met the new team/i,
    "I got to meet the new team yesterday.",
    "表达见到新团队的喜悦",
    "I was introduced to the new team yesterday.",
    "突出初次见面",
  ],
  [
    /busy but rewarding/i,
    "It's been a hectic week, but well worth it.",
    "先讲忙碌再强调收获",
    "It's been a full, productive week.",
    "productive 突出成果",
  ],
];
function alternatives(text: string, id: ScenarioId): Expression[] {
  const update = rewriteUpdate(text);
  if (update) return update;
  const intro = text.match(introduction);
  if (intro) {
    const [, role, years] = intro;
    return [
      {
        text: `I work as ${role}${years ? ` with ${years} years of experience` : ""}.`,
        tone: "更专业",
        zh_hint: "用 work as 介绍当前岗位",
      },
      {
        text: years
          ? `I've spent ${years} years as ${role}.`
          : `My current role is ${role.replace(/^an? /i, "")}.`,
        tone: "更简洁",
        zh_hint: "简要介绍工作背景",
      },
    ];
  }
  const forward = text.match(lookingForward);
  if (forward)
    return [
      {
        text: `I'm looking forward to ${forward[1]} you.`,
        tone: "更专业",
        zh_hint: "用进行时表达期待",
      },
      {
        text: `Looking forward to ${forward[1]} you!`,
        tone: "更简洁",
        zh_hint: "适合轻松的对话收尾",
      },
    ];
  const deadline = text.match(
    /^Could we (?:move|push back) the deadline to (\w+)\?$/i,
  );
  if (deadline)
    return [
      {
        text: `Would ${deadline[1]} work as a new deadline?`,
        tone: "更委婉",
        zh_hint: "邀请对方确认安排",
      },
      {
        text: `Can we aim for ${deadline[1]} instead?`,
        tone: "更简洁",
        zh_hint: "用 aim for 商量目标日期",
      },
    ];
  const negative = text.match(/^(I|We) (?:won't be able to|can't) (.+)[.!]$/i);
  if (negative) {
    const [, who, task] = negative;
    return [
      {
        text: `${who} can't ${task}.`,
        tone: "更简洁",
        zh_hint: "直接说明限制",
      },
      {
        text: `I'm afraid ${who === "I" ? who : "we"} won't be able to ${task}.`,
        tone: "更委婉",
        zh_hint: "用 I'm afraid 缓和拒绝的语气",
      },
    ];
  }
  const request = text.match(/^(?:Could|Would|Can) you (?:please )?(.+)\?$/i);
  if (request)
    return [
      {
        text: `${/^Can you/i.test(text) ? "Could" : "Can"} you ${request[1]}?`,
        tone: "更简洁",
        zh_hint: "直接说出请求",
      },
      {
        text: `Would you be able to ${request[1]}?`,
        tone: "更委婉",
        zh_hint: "先询问对方是否方便",
      },
    ];
  const delivery = text.match(/^(I|We) can deliver (next week|by Friday)\.$/i);
  if (delivery)
    return [
      {
        text: `${delivery[1]} can commit to delivery ${delivery[2]}.`,
        tone: "更专业",
        zh_hint: "明确承诺交付时间",
      },
      {
        text: `${delivery[1]} can ship ${delivery[2]}.`,
        tone: "更简洁",
        zh_hint: "用 ship 表达交付",
      },
    ];
  const match = suggestions.find(([pattern]) => pattern.test(text));
  if (match)
    return [
      { text: match[1], tone: "更专业", zh_hint: match[2] },
      {
        text: match[3],
        tone: /could|might|sorry/i.test(match[3]) ? "更委婉" : "更简洁",
        zh_hint: match[4],
      },
    ];
  const plan = text.match(/^(I|We)(?:'ll| will) (.+)\.$/i);
  if (plan)
    return [
      {
        text: `${plan[1]} plan to ${plan[2]}.`,
        tone: "更专业",
        zh_hint: "用 plan to 明确下一步安排",
      },
      {
        text: `${plan[1]} should be able to ${plan[2]}.`,
        tone: "更委婉",
        zh_hint: "尚未完全确定时，给承诺留一些余地",
      },
    ];
  // Offer useful next lines in the roleplay when a direct rewrite isn't available.
  const [professional, polite] = nextLines[id];
  return [
    { text: professional, tone: "更专业", zh_hint: "试着用这句话继续本轮对话" },
    { text: polite, tone: "更委婉", zh_hint: "邀请对方补充意见" },
  ];
}

const nextLines: Record<ScenarioId, ResponsePair> = {
  standup: [
    "I'll flag any blockers as soon as they come up.",
    "Is there anything else you'd like me to prioritize?",
  ],
  "client-followup": [
    "I'll follow up with a summary of the next steps.",
    "Would it help if I sent you a written update?",
  ],
  pushback: [
    "Let's agree on the priorities before we commit to a date.",
    "Could we revisit the scope together?",
  ],
  interview: [
    "I can walk you through a recent project.",
    "Would you like me to elaborate on my role?",
  ],
  "free-talk": [
    "Let's catch up over coffee this week.",
    "How have things been on your end?",
  ],
};

interface Context {
  scenarioId: ScenarioId;
  characterId?: string;
  userText: string;
  history: Message[];
  inputSource: InputSource;
  practiceTarget?: string;
  playerName?: string;
}

export function demoReply(
  {
    scenarioId: id,
    characterId,
    userText,
    history,
    playerName = "Alex",
  }: Context,
  highlight: boolean,
  natural: boolean,
  offTopic = false,
) {
  if (offTopic || flirt.test(userText.replaceAll("’", "'"))) {
    const [reply_en, reply_zh] = specialQuestions.redirect;
    return { reply_en, reply_zh };
  }
  const { followUps: choices, acknowledgments } = resolveCharacter(
    id,
    characterId,
  );
  const round = history.filter((m) => m.role === "user").length;
  const recent = history.filter((m) => m.role === "assistant").slice(-4);
  const unused = ([question]: ResponsePair) =>
    !recent.some((m) => m.text.endsWith(question));
  const special =
    id === "standup" && natural && /no blockers/i.test(userText)
      ? specialQuestions.clear
      : /delay/i.test(userText)
        ? specialQuestions.delay
        : id === "standup" && /feedback/i.test(userText)
          ? specialQuestions.feedback
          : undefined;
  const start = round % choices.length;
  const [question, zh] =
    special && unused(special)
      ? special
      : ([...choices.slice(start), ...choices.slice(0, start)].find(unused) ??
        choices[start]);
  const [praise, translation] = acknowledgments[highlight ? 1 : 0];
  return {
    reply_en: `${playerName}, ${praise} ${question}`,
    reply_zh: `${playerName}，${translation}${zh}`,
  };
}

export function demoCoach(context: Context): Feedback {
  const { scenarioId, userText, inputSource } = context;
  const { grammarChanged, ...lesson } = correct(userText, {
    spoken: inputSource === "voice",
  });
  const result = score({ ...context, ...lesson, grammarChanged });
  const redirect = flirt.test(userText.replaceAll("’", "'"));
  return {
    mode: "demo",
    ...lesson,
    ...result,
    ...demoReply(context, result.highlight, lesson.is_natural, redirect),
    better_expressions: alternatives(
      redirect ? nextLines[scenarioId][0] : lesson.corrected_en,
      scenarioId,
    ),
  };
}
