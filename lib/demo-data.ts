export type Exercise = {
  id: string; title: string; level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2"; type: "Listening" | "Reading";
  status: "Published" | "Draft"; due: string; submissions: number; pending: number;
};

export const exercises: Exercise[] = [
  { id: "a2-listening-4", title: "The Morning at the Station", level: "A2", type: "Listening", status: "Published", due: "Dec 28, 2026", submissions: 18, pending: 6 },
  { id: "b1-reading-2", title: "Urban Gardens", level: "B1", type: "Reading", status: "Published", due: "Dec 30, 2026", submissions: 14, pending: 4 },
  { id: "b2-listening-3", title: "Technology in the Workplace", level: "B2", type: "Listening", status: "Draft", due: "Jan 3, 2027", submissions: 0, pending: 0 },
  { id: "a1-reading-5", title: "A Day in the Library", level: "A1", type: "Reading", status: "Published", due: "Dec 27, 2026", submissions: 21, pending: 2 },
];

export const submissions = [
  { student: "John Smith", initials: "JS", exercise: "A2 Listening 4", type: "Listening", level: "A2", score: 90, status: "Completed", date: "Today, 14:35" },
  { student: "Sarah Brown", initials: "SB", exercise: "B1 Reading 2", type: "Reading", level: "B1", score: 85, status: "Completed", date: "Today, 13:18" },
  { student: "David White", initials: "DW", exercise: "B2 Listening 3", type: "Listening", level: "B2", score: null, status: "Awaiting grading", date: "Today, 12:42" },
  { student: "Emma Wilson", initials: "EW", exercise: "A1 Reading 5", type: "Reading", level: "A1", score: null, status: "Pending", date: "Yesterday, 17:05" },
];
