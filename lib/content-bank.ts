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

// Keep the original level quotas and add 100 new activities per type at each level.
const quotas: Record<BankLevel, number> = { A1: 130, A2: 140, B1: 150, B2: 160, C1: 170, C2: 180 };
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

function createQuestions(f: { name: string; title: string; day: string; time: string; place: string; goal: string; first: string; next: string; result: string; length: string }, level: BankLevel, variant: number): BankQuestion[] {
  const prompts = level === "A1"
    ? [`Who went to the activity?`, `Where did it happen?`, `When did ${f.name} go?`, `Why did ${f.name} go?`, `What did ${f.name} do first?`, `How long did the visit last?`, `What did ${f.name} do next?`, `What happened at the end?`]
    : level === "A2"
      ? [`Who took part in the activity?`, `Where did the activity take place?`, `When did ${f.name} visit?`, `What was ${f.name}'s main reason for going?`, `What did ${f.name} do first?`, `How long did the activity take?`, `What did ${f.name} do after that?`, `What was the result of the visit?`]
      : level === "B1"
        ? [`Who participated in the activity?`, `Where was the activity held?`, `When did ${f.name} arrive?`, `What was ${f.name}'s main aim?`, `Which task came first?`, `How long did the activity last?`, `What did ${f.name} do afterward?`, `What result did ${f.name} achieve?`]
        : level === "B2"
          ? [`Who took part in the session?`, `Which location hosted the activity?`, `When was the visit scheduled?`, `What objective guided ${f.name}'s visit?`, `What was the initial practical step?`, `What was the session's duration?`, `Which action followed the first step?`, `What outcome was the activity intended to produce?`]
          : level === "C1"
            ? [`Who was the central participant in the account?`, `At which venue did the activity occur?`, `When did the participant arrive?`, `Which objective motivated the visit?`, `What was the first action in the sequence?`, `How much time was allocated to the activity?`, `What subsequent task did ${f.name} undertake?`, `Which outcome did the experience ultimately enable?`]
            : [`Whose experience is described in the passage?`, `What was the setting for the activity?`, `At what point in the week and day did the visit take place?`, `What purpose did ${f.name} intend the visit to serve?`, `Which action initiated the practical sequence?`, `What was the activity's total duration?`, `What step followed the initial task?`, `What result was the participant ultimately working toward?`];
  const extraPrompts = level === "A1"
    ? [`Who explained what to do?`, `What could ${f.name} do when they had a question?`, `How did ${f.name} learn about the activity?`, `Who will ${f.name} tell about the visit?`]
    : level === "A2"
      ? [`Who gave instructions during the visit?`, `What could visitors do if they were unsure?`, `How did ${f.name} learn how the activity worked?`, `Who does ${f.name} plan to tell about the visit?`]
      : level === "B1"
        ? [`Who explained the stages of the activity?`, `What opportunity did visitors have when they needed clarification?`, `How did ${f.name} gain practical understanding?`, `Who would benefit from hearing about the experience?`]
        : level === "B2"
          ? [`Who provided guidance during the session?`, `How could participants resolve uncertainty?`, `What practical method helped ${f.name} understand the task?`, `Who might ${f.name} recommend the activity to?`]
          : level === "C1"
            ? [`Which person or group clarified the process?`, `What could participants do to resolve questions?`, `Through what approach did ${f.name} develop practical understanding?`, `What audience would ${f.name} consider recommending the activity to?`]
            : [`Who was responsible for making the procedure clear?`, `What means of clarification remained available to participants?`, `By what method did ${f.name} acquire a working understanding of the task?`, `To which prospective participant would the experience be most relevant?`];
  prompts.push(...extraPrompts);
  // Rotate passage-specific question wording so adjacent activities do not reuse
  // the same worksheet template while still testing details stated in the text.
  const questionForms: Array<Array<string>> = [
    [`In “${f.title},” whose experience is described?`, `Who visits ${f.place} in this account?`, `Which person is trying to ${f.goal}?`, `Whose actions are followed in the passage?`],
    [`What place does the title “${f.title}” refer to?`, `At which location does ${f.name} ${f.first}?`, `Where does this visit take place?`, `Which venue is connected to ${f.goal}?`],
    [`When does ${f.name} arrive at ${f.place}?`, `Give the day and time of the visit in “${f.title}.”`, `What time is mentioned for ${f.name}'s activity?`, `On what day is the activity described?`],
    [`What is ${f.name} hoping to do by visiting ${f.place}?`, `Which aim explains the visit in “${f.title}”?`, `Why does ${f.name} take part in this activity?`, `What does ${f.name} want to achieve at ${f.place}?`],
    [`Before doing anything else, how does ${f.name} begin?`, `What is the opening practical task in “${f.title}”?`, `Which action starts the visit?`, `What does ${f.name} do first at ${f.place}?`],
    [`How long does the activity in “${f.title}” last?`, `What duration is given for ${f.name}'s session?`, `For how much time does the first task continue?`, `How long are participants occupied?`],
    [`After ${f.first}, what does ${f.name} do?`, `Which later task follows the opening step at ${f.place}?`, `What is the next action in “${f.title}”?`, `Once the first task is done, what happens next?`],
    [`What is ${f.name} able to do as a result of the visit?`, `Which outcome closes “${f.title}”?`, `What useful result does the passage describe?`, `By the end, what has ${f.name} achieved?`],
    [`Who explains the process during ${f.name}'s visit?`, `Which helper gives instructions at ${f.place}?`, `Who makes the steps clear in “${f.title}”?`, `Who is available to guide the participants?`],
    [`When something is unclear, what can visitors do?`, `How can ${f.name} get help during the activity?`, `What does the helper invite participants to do?`, `What can the group do before continuing with a step?`],
    [`How does ${f.name} learn instead of only listening to instructions?`, `What practical approach helps ${f.name} understand the task?`, `How does the passage show learning through action?`, `What does ${f.name} do to learn each stage?`],
    [`Who does ${f.name} think would like this experience?`, `To whom would ${f.name} recommend “${f.title}”?`, `What kind of visitor could benefit from this activity?`, `Who might choose to try the activity next?`],
  ];
  for (let i = 0; i < prompts.length; i++) prompts[i] = questionForms[i][variant % questionForms[i].length];
  const facilitator = variant % 2 === 0 ? "the organiser" : "a staff member";
  const audience = level === "A1" || level === "A2" ? "a friend" : "someone who wants practical experience";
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
    [facilitator, [facilitator, "the host", "a student", "a visitor"]],
    ["ask questions", ["ask questions", "leave before it starts", "work without instructions", "skip the activity"]],
    ["by trying each step", ["by trying each step", "by watching from outside", "by reading a long report", "by memorising a list"]],
    [audience, [audience, "the organiser", "the whole school", "no one"]],
  ];
  return prompts.map((prompt, i) => {
    const [answer, ...distractors] = facts[i][1];
    const options = [...new Set([answer, ...distractors])];
    // Place the correct choice in a changing position. The old bank always
    // put it first, making every activity guessable without reading/listening.
    const correctPosition = (variant * 7 + i * 3 + f.title.length) % options.length;
    const shuffled = options.filter((option) => option !== answer);
    shuffled.splice(correctPosition, 0, answer);
    return { prompt, answer, options: shuffled, points: 1, kind: "choice" as const };
  });
}

const baseVerbs: Record<string, string> = {
  watered: "water", collected: "collect", read: "read", described: "describe", checked: "check",
  put: "put", booked: "book", made: "make", compared: "compare", washed: "wash", mixed: "mix",
  picked: "pick", filled: "fill", tuned: "tune", played: "play", looked: "look", wrote: "write",
  introduced: "introduce", explained: "explain", packed: "pack", borrowed: "borrow", sorted: "sort",
  measured: "measure", smoothed: "smooth", pressed: "press", asked: "ask", learned: "learn", created: "create",
};

function toBasePhrase(pastPhrase: string): string {
  const [pastVerb, ...rest] = pastPhrase.split(" ");
  return [baseVerbs[pastVerb] ?? pastVerb, ...rest].join(" ");
}

function makePassage(f: { name: string; day: string; time: string; place: string; goal: string; first: string; next: string; result: string; length: string }, type: "Listening" | "Reading", level: BankLevel, variant: number): string {
  if (type === "Listening") {
    const extra = level === "A1" || level === "A2"
      ? `\n\n${f.name}: It was useful. I will tell my friend about it.`
      : `\n\n${f.name}: The visit was useful because I could ask questions and try each step myself. I would recommend it to someone who wants practical experience.`;
    const facilitatorLine = variant % 2 === 0
      ? `The organiser explained each step and gave me time to ask questions.`
      : `A staff member explained each step and gave me time to ask questions.`;
    return `Host: Welcome. Today we are talking to ${f.name} about a recent activity.\n\n${f.name}: I went to ${f.place} on ${f.day} at ${f.time}. I wanted to ${f.goal}. First, I ${f.first}. The activity lasted ${f.length}. After that, I ${f.next}. ${facilitatorLine} I learned by trying each step. In the end, I was able to ${f.result}.${extra}`;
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
    : `The first step was to ${toBasePhrase(f.first)}. The activity lasted ${f.length}; afterward, ${f.name} ${f.next}.`;
  const close = level === "A1" || level === "A2"
    ? `At the end, ${f.name} could ${f.result}. The visit was useful, and ${f.name} will tell a friend about it.`
    : level === "B1" || level === "B2"
      ? `At the end, ${f.name} could ${f.result}. The visit was useful, and ${f.name} left with a clear next step. ${f.name} would recommend it to someone who wants practical experience.`
      : `By the end, ${f.name} could ${f.result}. The experience showed how a small, well-planned action can lead to a useful result. It also gave ${f.name} a clear idea of what to try next. ${f.name} would recommend it to someone who wants practical experience.`;
  const variantLine = variant % 2 === 0
    ? `The organiser explained each step and gave everyone time to ask questions.`
    : `A staff member explained each step and gave everyone time to ask questions.`;
  const readingExtension: Record<BankLevel, string> = {
    A1: `Some people were already working at the place. A helper showed ${f.name} how to begin and where to find the things needed for the task. ${f.name} worked slowly and looked carefully at each step. This was helpful because it was a new activity. The helper answered questions, and ${f.name} could try the task without feeling rushed. After the first part, ${f.name} looked at the result and then continued. The visit was not only about finishing one job. It was also a chance to learn something useful and practise it.`,
    A2: `At the start, a volunteer explained what to expect and where each item belonged. This helped ${f.name} follow the instructions without rushing. When a small question came up, ${f.name} could ask for help and continue. The group took time to notice what was working well and what might need more care. ${f.name} saw that preparing first made the later work easier. Everyone could practise, compare what they had done, and make a small change if necessary. By the end, the activity felt easier than it had at the beginning, and ${f.name} had a clear idea of what to remember next time.`,
    B1: `A volunteer explained why each stage mattered before the group began. That made it easier to connect the practical task with ${f.goal}. ${f.name} noticed that small decisions made earlier could save time later. By comparing the first and second steps, ${f.name} could see how one action prepared the way for another. The group also had time to review its progress and ask for clarification. Rather than simply following instructions, participants could observe the result of each choice and adjust their approach. This gave ${f.name} a useful lesson that could be applied to similar activities in the future.`,
    B2: `The session was organised so participants could put the explanation into practice straight away. They could compare approaches and ask for clarification whenever something was uncertain. For ${f.name}, the most useful part was seeing how an early choice affected the later result. Careful preparation did not make the task slower; it helped prevent avoidable mistakes and made the outcome more dependable. Participants were also encouraged to explain the reasoning behind their decisions, which made the activity more than a simple sequence of instructions. By the end, ${f.name} could identify which parts of the process were most effective and why.`,
    C1: `What distinguished the session was its emphasis on process as well as completion. The facilitator linked each practical decision to the overall aim, helping participants understand why preparation, timing, and follow-through mattered. ${f.name} found the sequence more instructive than a demonstration alone: by acting, assessing the result, and adjusting the next step, the learner could identify which choices had genuine consequences. The discussion also encouraged participants to consider whether their method could be adapted to different circumstances. This gave the visit value beyond the immediate task and helped ${f.name} form a more considered approach to similar challenges.`,
    C2: `The session's value lay not merely in the activity itself, but in the way it made judgment visible. Participants considered how an initial decision could improve or restrict the options available later, and how to distinguish a convenient outcome from a dependable one. That framing helped ${f.name} connect the task with broader questions of planning, evidence, and responsibility. A short visit could not provide mastery, but it offered a disciplined method: observe the conditions, make a reasoned choice, evaluate its effects, and revise the approach where necessary. The result was a transferable framework rather than a one-off demonstration.`,
  };
  return `${opening}\n\n${sequence} ${variantLine}\n\n${readingExtension[level]} ${f.name} learned by trying each step.\n\n${close}`;
}

function createExercise(level: BankLevel, index: number, type: "Listening" | "Reading"): BankExercise {
  const levelOffset = (Object.keys(quotas) as BankLevel[]).indexOf(level) * 7;
  const typeOffset = type === "Listening" ? 13 : 0;
  const shiftedIndex = index + levelOffset + typeOffset;
  const topic = topics[shiftedIndex % topics.length];
  const variant = Math.floor(shiftedIndex / topics.length);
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
    description: `${level} ${type.toLowerCase()} practice · Activity ${label} · 12 questions`,
    level,
    type,
    passage,
    ...(type === "Listening" ? { audioText: passage } : {}),
    questions: createQuestions(facts, level, variant),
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

export const contentTotals = (Object.keys(quotas) as BankLevel[]).reduce(
  (totals, level) => ({
    reading: totals.reading + contentCounts[level].reading,
    listening: totals.listening + contentCounts[level].listening,
  }),
  { reading: 0, listening: 0 },
);
