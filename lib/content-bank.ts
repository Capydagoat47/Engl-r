export type BankLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
export type BankQuestion = { prompt: string; options: string[]; answer: string; points: number; kind: "choice" };
export type BankExercise = {
  id: string;
  title: string;
  description: string;
  level: BankLevel;
  type: "Listening" | "Reading";
  passage: string;
  audioText?: string;
  questions: BankQuestion[];
  published: true;
  due: string;
  assigned: string[];
  created: string;
};

const quotas: Record<BankLevel, number> = { A1: 30, A2: 40, B1: 50, B2: 60, C1: 70, C2: 80 };
const people = ["Maya", "Daniel", "Nora", "Leo", "Amira", "Ethan", "Sofia", "Noah", "Lina", "Omar"];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const times = ["9:10 a.m.", "10:30 a.m.", "11:45 a.m.", "1:20 p.m.", "2:40 p.m.", "4:15 p.m.", "5:30 p.m."];
const lengths = ["twenty minutes", "half an hour", "forty minutes", "one hour", "seventy-five minutes"];
const topics = [
  { title: "A visit to the community garden", place: "Riverside Community Garden", goal: "learn how neighbours grow vegetables", first: "watered the young tomato plants", next: "labelled a row of herbs", result: "take home a small bag of fresh mint" },
  { title: "The new library club", place: "Maple Street Library", goal: "join a weekly reading group", first: "collected a membership card", next: "chose a short mystery story", result: "borrow a book for the week" },
  { title: "Getting ready for a school trip", place: "the school reception", goal: "check the trip schedule", first: "read the notice on the wall", next: "packed a water bottle", result: "meet the class beside the main gate" },
  { title: "A helpful visit to the repair cafe", place: "the neighbourhood repair cafe", goal: "fix a desk lamp instead of replacing it", first: "described the problem to a volunteer", next: "tested a new light bulb", result: "leave with a working lamp" },
  { title: "Planning a weekend bike ride", place: "the cycle centre", goal: "prepare for a ride along the canal", first: "checked the tyre pressure", next: "borrowed a small repair kit", result: "follow a safer route by the water" },
  { title: "A first day at the art studio", place: "Willow Lane Art Studio", goal: "try a beginner's pottery class", first: "put on a protective apron", next: "pressed a shape into the clay", result: "take a small bowl home after it dries" },
  { title: "Finding a quiet place to study", place: "the central study centre", goal: "finish a presentation before Friday", first: "booked a desk near the window", next: "made a list of three main ideas", result: "complete the first two slides" },
  { title: "A morning at the food market", place: "North Square Market", goal: "buy ingredients for a family meal", first: "compared the prices of apples", next: "asked a stallholder about local cheese", result: "prepare a simple meal with seasonal food" },
  { title: "Learning to make a simple lunch", place: "the Oak Street cooking room", goal: "learn a quick and healthy recipe", first: "washed the vegetables", next: "mixed rice with beans", result: "serve lunch before the afternoon lesson" },
  { title: "A tour of the science centre", place: "Harbour Science Centre", goal: "see an exhibit about clean energy", first: "picked up a visitor map", next: "watched a model wind turbine", result: "understand how moving air can make electricity" },
  { title: "Helping at an animal shelter", place: "Green Hill Animal Shelter", goal: "help the staff prepare for visitors", first: "filled two bowls with water", next: "read a dog's care card", result: "help one calm dog meet a new family" },
  { title: "A music lesson after school", place: "Room 12 at the music school", goal: "practise a new song for a small concert", first: "tuned the guitar", next: "played the chorus slowly", result: "perform the song with fewer pauses" },
  { title: "A walk through the history museum", place: "the Old Town Museum", goal: "learn how the town changed over time", first: "looked at a map from 100 years ago", next: "read a letter from a local shopkeeper", result: "notice how the market street grew" },
  { title: "Choosing plants for a balcony", place: "the Green Corner plant shop", goal: "find plants that need little water", first: "checked the sunny side of the balcony", next: "compared two kinds of small plants", result: "choose hardy plants for the summer" },
  { title: "Preparing for a job interview", place: "the careers advice office", goal: "feel more confident in an interview", first: "wrote down two work examples", next: "practised a clear introduction", result: "answer common questions more calmly" },
  { title: "A bus journey across town", place: "Westbridge Bus Station", goal: "reach a new sports centre", first: "checked the route number", next: "asked the driver about the last stop", result: "get off beside the sports centre" },
  { title: "The neighbourhood clean-up", place: "the footpath near Lake Park", goal: "make the walking path safer", first: "put on a pair of gloves", next: "sorted bottles from paper", result: "leave the path clear for other walkers" },
  { title: "A conversation at the help desk", place: "the town information desk", goal: "find a free evening class", first: "explained an interest in photography", next: "looked through the class timetable", result: "save a place in a beginner course" },
  { title: "A day at the coastal observatory", place: "Seaview Coastal Observatory", goal: "understand how scientists track the tide", first: "read the tide chart", next: "watched a sensor collect measurements", result: "explain why the water level changes" },
  { title: "Organising a shared workspace", place: "the Cedar Works co-working space", goal: "make a team meeting more focused", first: "wrote the meeting goal on a board", next: "gave each person a short turn to speak", result: "finish with clear next steps" },
  { title: "A visit to the textile workshop", place: "the South Mill textile workshop", goal: "see how old fabric can be reused", first: "sorted cotton scraps by colour", next: "joined the pieces into a patchwork square", result: "turn leftover cloth into a useful item" },
  { title: "Learning about local birds", place: "the marshland visitor centre", goal: "identify birds without disturbing them", first: "borrowed a pair of binoculars", next: "made a quiet note of a bird's colours", result: "record an observation from a safe distance" },
  { title: "A small project at the makerspace", place: "the Eastside Makerspace", goal: "build a simple phone stand", first: "measured a piece of recycled wood", next: "smoothed the cut edge with sandpaper", result: "make a stable stand for a desk" },
  { title: "Planning a community film night", place: "the Hilltop Community Hall", goal: "organise a film night for local families", first: "asked neighbours to suggest a film", next: "checked the projector and seating", result: "welcome guests to a comfortable event" },
  { title: "A lesson at the language exchange", place: "the Saturday language exchange", goal: "speak more clearly with new people", first: "introduced themself to a partner", next: "asked follow-up questions about hobbies", result: "keep a friendly conversation going" },
  { title: "A visit to the energy advice centre", place: "the Home Energy Advice Centre", goal: "reduce wasted energy at home", first: "looked at a recent electricity bill", next: "learned how to seal a draughty window", result: "make one useful change at home" },
  { title: "Making a route for a walking group", place: "the Hillview walking club", goal: "plan a route suitable for new walkers", first: "checked the distance on a map", next: "found a rest stop near a pond", result: "choose a route with a safe place to pause" },
  { title: "A workshop on digital privacy", place: "the public digital learning room", goal: "protect personal information online", first: "checked the privacy settings", next: "created a longer password", result: "recognise a safer way to sign in" },
  { title: "A visit to the river research station", place: "the Brookfield River Station", goal: "learn how water quality is measured", first: "put a sample bottle in a clean tray", next: "compared the sample colour with a chart", result: "understand one sign of a healthy river" },
  { title: "Preparing a school garden open day", place: "the school garden", goal: "welcome families to a garden open day", first: "made a simple welcome sign", next: "set out chairs near the raised beds", result: "help visitors find the activity tables" },
];

function choices(answer: string, others: string[]): string[] {
  return [answer, ...others.filter((item) => item !== answer).slice(0, 3)];
}

function createQuestions(f: { name: string; day: string; time: string; place: string; goal: string; first: string; next: string; result: string; length: string }, level: BankLevel): BankQuestion[] {
  const prompts = level === "A1"
    ? [`Who went to the activity?`, `Where did it happen?`, `When did ${f.name} go?`, `Why did ${f.name} go?`, `What did ${f.name} do first?`, `How long did the visit last?`, `What did ${f.name} do next?`, `What happened at the end?`]
    : level === "A2"
      ? [`Who took part in the activity?`, `Where did the activity take place?`, `When did ${f.name} visit?`, `What was ${f.name}'s main reason for going?`, `What did ${f.name} do first?`, `How long did the activity take?`, `What did ${f.name} do after that?`, `What was the result of the visit?`]
      : [`Who participated in the activity?`, `At which place did it take place?`, `On what day and at what time did ${f.name} arrive?`, `What was the main purpose of the visit?`, `Which action did ${f.name} take at the beginning?`, `How much time did the activity require?`, `What did ${f.name} do after the first task?`, `What outcome did ${f.name} hope to achieve?`];
  const dayChoices = [f.day, ...days.filter((d) => d !== f.day).slice(0, 3)];
  const timeChoices = [f.time, ...times.filter((t) => t !== f.time).slice(0, 3)];
  const lengthChoices = [f.length, ...lengths.filter((d) => d !== f.length).slice(0, 3)];
  const facts: Array<[string, string[]]> = [
    [f.name, choices(f.name, people)],
    [f.place, choices(f.place, topics.map((t) => t.place))],
    [`${f.day}, ${f.time}`, [`${f.day}, ${f.time}`, ...dayChoices.slice(1).map((d) => `${d}, ${f.time}`), ...timeChoices.slice(1, 2).map((t) => `${f.day}, ${t}`)]],
    [f.goal, choices(f.goal, topics.map((t) => t.goal))],
    [f.first, choices(f.first, topics.map((t) => t.first))],
    [f.length, lengthChoices],
    [f.next, choices(f.next, topics.map((t) => t.next))],
    [f.result, choices(f.result, topics.map((t) => t.result))],
  ];
  return prompts.map((prompt, i) => ({ prompt, answer: facts[i][0], options: facts[i][1], points: 1, kind: "choice" }));
}

function makePassage(f: { name: string; day: string; time: string; place: string; goal: string; first: string; next: string; result: string; length: string }, type: "Listening" | "Reading", level: BankLevel, variant: number): string {
  if (type === "Listening") {
    const extra = level === "A1" || level === "A2"
      ? `\n\n${f.name}: It was useful. I will tell my friend about it.`
      : `\n\n${f.name}: The visit was useful because I could ask questions and try each step myself. I would recommend it to someone who wants practical experience.`;
    return `Host: Welcome. Today we are talking to ${f.name} about a recent activity.\n\n${f.name}: I went to ${f.place} on ${f.day} at ${f.time}. I wanted to ${f.goal}. First, I ${f.first}. The activity lasted ${f.length}. After that, I ${f.next}. In the end, I was able to ${f.result}.${extra}`;
  }
  const opening = level === "A1"
    ? `${f.name} went to ${f.place} on ${f.day}. It was ${f.time}. ${f.name} wanted to ${f.goal}.`
    : level === "A2"
      ? `On ${f.day}, at ${f.time}, ${f.name} visited ${f.place}. The main reason was to ${f.goal}.`
      : level === "B1" || level === "B2"
        ? `${f.name} visited ${f.place} on ${f.day} at ${f.time} with a clear aim: to ${f.goal}. The activity offered a practical way to learn by doing.`
        : `When ${f.name} arrived at ${f.place} on ${f.day} at ${f.time}, the purpose was clear: to ${f.goal}. Rather than relying on a long explanation, the activity introduced the process through a sequence of practical steps.`;
  const sequence = level === "A1"
    ? `First, ${f.name} ${f.first}. The activity took ${f.length}. Then ${f.name} ${f.next}.`
    : `The first step was to ${f.first.replace(/ed\b/, "")}. The activity lasted ${f.length}; afterward, ${f.name} ${f.next}.`;
  const close = level === "C1" || level === "C2"
    ? `By the end, ${f.name} could ${f.result}. The experience showed how a small, well-planned action can lead to a useful result. It also gave ${f.name} a clear idea of what to try next.`
    : `At the end, ${f.name} could ${f.result}. The visit was useful, and ${f.name} left with a clear next step.`;
  const variantLine = variant % 2 === 0
    ? `The organiser explained each step and gave everyone time to ask questions.`
    : `A staff member answered questions and made sure that each visitor could take part.`;
  return `${opening}\n\n${sequence} ${variantLine}\n\n${close}`;
}

function createExercise(level: BankLevel, index: number, type: "Listening" | "Reading"): BankExercise {
  const topic = topics[index % topics.length];
  const variant = Math.floor(index / topics.length);
  const name = people[(index + variant) % people.length];
  const day = days[(index + variant * 2) % days.length];
  const time = times[(index * 2 + variant) % times.length];
  const length = lengths[(index + variant) % lengths.length];
  const facts = { ...topic, name, day, time, length };
  const passage = makePassage(facts, type, level, variant);
  const label = String(index + 1).padStart(2, "0");
  return {
    id: `bank-${type.toLowerCase()}-${level.toLowerCase()}-${label}`,
    title: `${topic.title} · ${label}`,
    description: `${level} ${type.toLowerCase()} practice · Activity ${label} · 8 questions`,
    level,
    type,
    passage,
    ...(type === "Listening" ? { audioText: passage } : {}),
    questions: createQuestions(facts, level),
    published: true,
    due: "",
    assigned: [],
    created: "2026-01-01T00:00:00.000Z",
  };
}

export const contentBank: BankExercise[] = (Object.keys(quotas) as BankLevel[]).flatMap((level) =>
  (["Reading", "Listening"] as const).flatMap((type) =>
    Array.from({ length: quotas[level] }, (_, index) => createExercise(level, index, type)),
  ),
);

export const contentCounts = Object.fromEntries(
  (Object.keys(quotas) as BankLevel[]).map((level) => [level, {
    reading: quotas[level],
    listening: quotas[level],
  }]),
) as Record<BankLevel, { reading: number; listening: number }>;
