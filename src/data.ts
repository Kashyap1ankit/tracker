export type SubjectId = "ds" | "python" | "dbms" | "os" | "adhoc" | "eaa";
export type SessionKind = "Theory" | "Lab" | "Sports";
export type DayStatus = "unmarked" | "attended" | "missed" | "holiday";

export interface Session {
  subject: SubjectId;
  label: string;
  kind: SessionKind;
  units: number;
}

export interface DayEntry {
  date: string; // YYYY-MM-DD
  sessions: Session[];
  planned: "attend" | "miss" | "none";
}

export const SUBJECTS: { id: SubjectId; name: string; short: string; color: string }[] = [
  { id: "ds", name: "Data Structures", short: "DS", color: "#60a5fa" },
  { id: "python", name: "Python", short: "Python", color: "#a78bfa" },
  { id: "dbms", name: "DBMS", short: "DBMS", color: "#34d399" },
  { id: "os", name: "Operating Systems", short: "OS", color: "#f59e0b" },
  { id: "adhoc", name: "Adhoc", short: "Adhoc", color: "#f472b6" },
  { id: "eaa", name: "EAA Sports", short: "EAA", color: "#22d3ee" },
];

const sessionsByDay: Record<number, Session[]> = {
  1: [
    { subject: "adhoc", label: "Adhoc Theory", kind: "Theory", units: 1 },
    { subject: "ds", label: "DS Theory", kind: "Theory", units: 2 },
    { subject: "dbms", label: "DBMS Theory", kind: "Theory", units: 1 },
  ],
  2: [
    { subject: "python", label: "Python Theory", kind: "Theory", units: 2 },
    { subject: "os", label: "OS Theory", kind: "Theory", units: 2 },
    { subject: "dbms", label: "DBMS Theory", kind: "Theory", units: 2 },
  ],
  3: [
    { subject: "python", label: "Python Lab", kind: "Lab", units: 2 },
    { subject: "os", label: "OS/SIM Lab", kind: "Lab", units: 2 },
    { subject: "os", label: "OS Theory", kind: "Theory", units: 1 },
  ],
  4: [
    { subject: "eaa", label: "EAA Sports", kind: "Sports", units: 2 },
    { subject: "adhoc", label: "Adhoc Theory", kind: "Theory", units: 2 },
    { subject: "dbms", label: "DBMS Lab", kind: "Lab", units: 2 },
    { subject: "ds", label: "DS Theory", kind: "Theory", units: 1 },
  ],
  5: [
    { subject: "ds", label: "DS Lab", kind: "Lab", units: 2 },
    { subject: "python", label: "Python Theory", kind: "Theory", units: 1 },
  ],
};

const plannedAttend = new Set([
  // Midsem period
  "2027-01-04","2027-01-05","2027-01-06","2027-01-07","2027-01-08",
  "2027-01-11","2027-01-13","2027-01-14",
  "2027-01-19","2027-01-22",
  "2027-01-25","2027-01-26","2027-01-27","2027-01-28","2027-01-29",
  "2027-02-01","2027-02-03","2027-02-04",
  "2027-02-09","2027-02-10","2027-02-11","2027-02-12",
  "2027-02-15","2027-02-16","2027-02-19",
  "2027-02-22","2027-02-23","2027-02-24",
  // Post-midsem period
  "2027-03-08","2027-03-10","2027-03-11","2027-03-12",
  "2027-03-16","2027-03-17","2027-03-18","2027-03-19",
  "2027-03-29","2027-03-30","2027-03-31","2027-04-01","2027-04-02",
  "2027-04-08","2027-04-09",
  "2027-04-12","2027-04-13","2027-04-14","2027-04-15",
  "2027-04-20","2027-04-21","2027-04-23",
  "2027-04-26",
]);

const plannedMiss = new Set([
  "2027-01-12","2027-01-15","2027-01-18","2027-01-20","2027-01-21",
  "2027-02-02","2027-02-05","2027-02-08","2027-02-17","2027-02-18",
  "2027-03-09","2027-03-15",
  "2027-04-05","2027-04-06","2027-04-07","2027-04-16",
  "2027-04-19","2027-04-22","2027-04-27","2027-04-28",
]);

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function isTeachingDate(d: Date): boolean {
  const day = d.getDay();
  if (day === 0 || day === 6) return false;
  const key = iso(d);
  if (key < "2027-01-04" || key > "2027-04-28") return false;
  if (key >= "2027-02-25" && key <= "2027-03-07") return false;
  if (key >= "2027-03-20" && key <= "2027-03-28") return false;
  return true;
}

export function buildSchedule(): DayEntry[] {
  const result: DayEntry[] = [];
  const start = new Date(2027, 0, 4);
  const end = new Date(2027, 3, 28);
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (!isTeachingDate(d)) continue;
    const date = iso(d);
    const daySessions = sessionsByDay[d.getDay()] ?? [];
    const planned = plannedAttend.has(date) ? "attend" : plannedMiss.has(date) ? "miss" : "none";
    result.push({ date, sessions: daySessions, planned });
  }
  return result;
}

export const INITIAL_SCHEDULE = buildSchedule();

export const ACADEMIC_DATES = {
  start: "2027-01-04",
  midsemStart: "2027-02-25",
  midsemEnd: "2027-03-07",
  breakStart: "2027-03-20",
  breakEnd: "2027-03-28",
  regularEnd: "2027-04-28",
  makeupStart: "2027-04-29",
  makeupEnd: "2027-04-30",
  endsemStart: "2027-05-04",
  endsemEnd: "2027-05-14",
};
