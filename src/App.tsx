import { useEffect, useMemo, useState } from "react";
import {
  Activity, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert,
  Download, GraduationCap, LayoutDashboard, RotateCcw, Settings, ShieldCheck,
  Upload, X, Clock3, BookOpen, FlaskConical, Dumbbell
} from "lucide-react";
import {
  ACADEMIC_DATES, INITIAL_SCHEDULE, SUBJECTS, type DayEntry, type DayStatus,
  type SubjectId
} from "./data";

type SavedState = {
  statuses: Record<string, DayStatus>;
  notes: Record<string, string>;
  version: number;
};

const STORAGE_KEY = "mca-ai-2-attendance-v1";
const emptyState: SavedState = { statuses: {}, notes: {}, version: 1 };

function loadState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as SavedState;
    return { ...emptyState, ...parsed, statuses: parsed.statuses ?? {}, notes: parsed.notes ?? {} };
  } catch {
    return emptyState;
  }
}

function fmtDate(iso: string, options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", options);
}
function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}
function unitsFor(day: DayEntry, subject?: SubjectId) {
  return day.sessions.filter(s => !subject || s.subject === subject).reduce((n, s) => n + s.units, 0);
}
function pct(a: number, t: number) {
  return t ? (a / t) * 100 : 0;
}
function round(n: number) {
  return Math.round(n * 10) / 10;
}
function statusFor(day: DayEntry, statuses: Record<string, DayStatus>): DayStatus {
  return statuses[day.date] ?? "unmarked";
}
function dayStatusLabel(status: DayStatus) {
  return ({ attended: "Attended", missed: "Missed", holiday: "Holiday / cancelled", unmarked: "Not marked" })[status];
}
function subjectColor(id: SubjectId) {
  return SUBJECTS.find(s => s.id === id)?.color ?? "#94a3b8";
}

export default function App() {
  const [saved, setSaved] = useState<SavedState>(() => loadState());
  const [tab, setTab] = useState<"overview" | "calendar" | "subjects" | "settings">("overview");
  const [selectedDate, setSelectedDate] = useState(INITIAL_SCHEDULE[0]?.date ?? "2027-01-04");
  const [month, setMonth] = useState("2027-01");
  const [showOnlyPending, setShowOnlyPending] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  }, [saved]);

  const schedule = INITIAL_SCHEDULE;
  const selectedDay = schedule.find(d => d.date === selectedDate);
  const markedDays = Object.values(saved.statuses).filter(s => s !== "unmarked").length;
  const attendedDays = Object.values(saved.statuses).filter(s => s === "attended").length;
  const missedDays = Object.values(saved.statuses).filter(s => s === "missed").length;

  const actualStats = useMemo(() => SUBJECTS.map(subject => {
    let attended = 0, total = 0, pending = 0, plannedAttend = 0, plannedTotal = 0;
    for (const day of schedule) {
      const units = unitsFor(day, subject.id);
      if (!units) continue;
      const status = statusFor(day, saved.statuses);
      if (status === "attended") { attended += units; total += units; }
      else if (status === "missed") { total += units; }
      else if (status === "unmarked") pending += units;
      if (day.planned !== "none") {
        plannedTotal += units;
        if (day.planned === "attend") plannedAttend += units;
      }
    }
    return { ...subject, attended, total, pending, percent: pct(attended, total), plannedAttend, plannedTotal };
  }), [schedule, saved.statuses]);

  const forecastStats = useMemo(() => SUBJECTS.map(subject => {
    let attended = 0, total = 0;
    for (const day of schedule) {
      const units = unitsFor(day, subject.id);
      if (!units) continue;
      const status = statusFor(day, saved.statuses);
      if (status === "attended") { attended += units; total += units; }
      else if (status === "missed") total += units;
      else if (status === "unmarked") {
        total += units;
        if (day.planned === "attend") attended += units;
      }
    }
    return { ...subject, attended, total, percent: pct(attended, total) };
  }), [schedule, saved.statuses]);

  const todayKey = dateKey(new Date());
  const todayEntry = schedule.find(d => d.date === todayKey);
  const pendingDays = schedule.filter(d => statusFor(d, saved.statuses) === "unmarked");
  const nextPending = pendingDays.find(d => d.date >= todayKey) ?? pendingDays[0];

  function updateStatus(date: string, status: DayStatus) {
    setSaved(prev => ({ ...prev, statuses: { ...prev.statuses, [date]: status } }));
    setToast(status === "attended" ? "Day marked attended" : status === "missed" ? "Day marked missed" : status === "holiday" ? "Date excluded from attendance" : "Attendance mark cleared");
    window.setTimeout(() => setToast(""), 2200);
  }
  function updateNote(date: string, note: string) {
    setSaved(prev => ({ ...prev, notes: { ...prev.notes, [date]: note } }));
  }
  function markPlannedRange() {
    setSaved(prev => {
      const statuses = { ...prev.statuses };
      schedule.forEach(d => {
        if (statuses[d.date] == null && d.planned !== "none") statuses[d.date] = d.planned === "attend" ? "attended" : "missed";
      });
      return { ...prev, statuses };
    });
    setToast("Suggested plan copied into attendance. You can edit any date.");
    window.setTimeout(() => setToast(""), 2500);
  }
  function exportBackup() {
    const blob = new Blob([JSON.stringify({ ...saved, exportedAt: new Date().toISOString() }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "mca-ai-2-attendance-backup.json"; a.click();
    URL.revokeObjectURL(url);
  }
  function importBackup(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== "object" || !parsed.statuses) throw new Error("Invalid backup");
        setSaved({ ...emptyState, ...parsed, statuses: parsed.statuses, notes: parsed.notes ?? {} });
        setToast("Backup imported successfully");
      } catch {
        setToast("Could not import: file is not a valid attendance backup");
      }
      window.setTimeout(() => setToast(""), 3000);
    };
    reader.readAsText(file);
  }
  function resetAll() {
    if (!window.confirm("Delete all attendance marks and notes from this browser? This cannot be undone unless you exported a backup.")) return;
    setSaved(emptyState);
  }

  const monthDates = useMemo(() => {
    const [y, m] = month.split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const days = new Date(y, m, 0).getDate();
    return { y, m, startOffset, days };
  }, [month]);

  const changeMonth = (delta: number) => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><GraduationCap size={22}/></div>
          <div><strong>Attendly</strong><span>MCA-AI-2 · NIT Patna</span></div>
        </div>
        <div className="side-label">WORKSPACE</div>
        <nav>
          <button className={tab === "overview" ? "nav-item active" : "nav-item"} onClick={() => setTab("overview")}><LayoutDashboard size={18}/> Overview</button>
          <button className={tab === "calendar" ? "nav-item active" : "nav-item"} onClick={() => setTab("calendar")}><CalendarDays size={18}/> Daily calendar</button>
          <button className={tab === "subjects" ? "nav-item active" : "nav-item"} onClick={() => setTab("subjects")}><BookOpen size={18}/> Subjects</button>
          <button className={tab === "settings" ? "nav-item active" : "nav-item"} onClick={() => setTab("settings")}><Settings size={18}/> Settings & backup</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="local-pill"><ShieldCheck size={15}/> Saved on this device</div>
          <p>No account or backend. Export a backup before changing devices or clearing browser data.</p>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">EVEN SEMESTER · 2027</div><h1>{tab === "overview" ? "Attendance overview" : tab === "calendar" ? "Daily attendance" : tab === "subjects" ? "Subject breakdown" : "Settings & backup"}</h1></div>
          <div className="top-actions"><span className="semester-chip"><span className="live-dot"/> Jan 04 – Apr 28</span><div className="avatar">AK</div></div>
        </header>

        {tab === "overview" && (
          <>
            <section className="welcome-row">
              <div><h2>Your semester, under control.</h2><p>Track each college day as a whole. All scheduled classes on that day are marked together.</p></div>
              <button className="btn btn-primary" onClick={() => { setTab("calendar"); setSelectedDate(todayEntry?.date ?? nextPending?.date ?? "2027-01-04"); }}><CalendarDays size={16}/> Mark attendance</button>
            </section>
            <section className="stats-grid">
              <StatCard label="Attendance marked" value={`${markedDays}/${schedule.length}`} detail={`${pendingDays.length} teaching days still pending`} icon={<CalendarDays size={18}/>} />
              <StatCard label="Days attended" value={String(attendedDays)} detail={`${missedDays} full days missed`} icon={<Check size={18}/>} />
              <StatCard label="Current attendance" value={actualStats.some(s => s.total) ? `${round(actualStats.reduce((a,s)=>a+s.attended,0) / Math.max(1, actualStats.reduce((a,s)=>a+s.total,0)) * 100)}%` : "—"} detail="Weighted by attendance units" icon={<Activity size={18}/>} />
              <StatCard label="Next unmarked day" value={nextPending ? fmtDate(nextPending.date, { day: "numeric", month: "short" }) : "All done"} detail={nextPending ? nextPending.sessions.map(s=>s.label).join(" · ") : "No pending dates"} icon={<Clock3 size={18}/>} />
            </section>

            <section className="section-heading"><div><h3>Subject attendance</h3><p>Actual attendance from the days you have marked.</p></div><button className="text-btn" onClick={() => setTab("subjects")}>View details <ChevronRight size={15}/></button></section>
            <div className="subject-grid">
              {actualStats.map(s => <SubjectCard key={s.id} subject={s} />)}
            </div>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-head"><div><h3>Today's check-in</h3><p>{todayEntry ? fmtDate(todayEntry.date, { weekday: "long", day: "numeric", month: "long" }) : "Current date is outside the configured teaching period."}</p></div><span className="tag">{todayEntry ? dayStatusLabel(statusFor(todayEntry, saved.statuses)) : "No class"}</span></div>
                {todayEntry ? <DayDetail day={todayEntry} status={statusFor(todayEntry, saved.statuses)} onStatus={updateStatus} note={saved.notes[todayEntry.date] ?? ""} onNote={updateNote}/> : <EmptyState text="The tracker is configured for the 2027 even semester. Open Daily calendar to review your planned dates."/>}
              </div>
              <div className="panel plan-panel">
                <div className="panel-head"><div><h3>Suggested attendance plan</h3><p>Preloaded from your day-by-day schedule.</p></div><span className="plan-icon"><ShieldCheck size={18}/></span></div>
                <div className="plan-numbers"><div><strong>{schedule.filter(d=>d.planned==="attend").length}</strong><span>planned attend days</span></div><div><strong>{schedule.filter(d=>d.planned==="miss").length}</strong><span>planned miss days</span></div></div>
                <p className="muted small">The plan is a forecast, not a record. Mark what actually happened. You can copy the suggested plan into attendance in Settings.</p>
                <button className="btn btn-secondary full" onClick={markPlannedRange}>Apply suggested plan to tracker</button>
              </div>
            </section>
          </>
        )}

        {tab === "calendar" && (
          <section className="calendar-layout">
            <div className="panel calendar-panel">
              <div className="calendar-toolbar"><div><h3>Semester calendar</h3><p>Choose a teaching date to record the whole day.</p></div><div className="month-switch"><button onClick={()=>changeMonth(-1)} aria-label="Previous month"><ChevronLeft size={17}/></button><strong>{new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</strong><button onClick={()=>changeMonth(1)} aria-label="Next month"><ChevronRight size={17}/></button></div></div>
              <div className="calendar-grid weekday-row">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(x=><div key={x}>{x}</div>)}</div>
              <div className="calendar-grid date-grid">
                {Array.from({length: monthDates.startOffset}, (_,i)=><div key={`blank-${i}`} className="date-cell blank"/>)}
                {Array.from({length: monthDates.days}, (_,i)=>{
                  const d = new Date(monthDates.y, monthDates.m-1, i+1);
                  const key = dateKey(d);
                  const entry = schedule.find(x=>x.date===key);
                  const status = entry ? statusFor(entry,saved.statuses) : "unmarked";
                  const selected = selectedDate === key;
                  const cls = !entry ? "date-cell no-class" : `date-cell ${status}`;
                  return <button key={key} className={`${cls} ${selected?"selected":""}`} onClick={()=>{if(entry) setSelectedDate(key);}} disabled={!entry}>
                    <span>{i+1}</span>{entry && <i/>}
                  </button>;
                })}
              </div>
              <div className="legend"><span><i className="dot attended"/> Attended</span><span><i className="dot missed"/> Missed</span><span><i className="dot unmarked"/> Pending</span><span><i className="dot holiday"/> Excluded</span></div>
            </div>
            <div className="panel day-panel">
              {selectedDay ? <DayDetail day={selectedDay} status={statusFor(selectedDay,saved.statuses)} onStatus={updateStatus} note={saved.notes[selectedDay.date]??""} onNote={updateNote}/> : <EmptyState text="Select a teaching date from the calendar."/>}
            </div>
          </section>
        )}

        {tab === "subjects" && (
          <section className="subjects-page">
            <div className="callout"><CircleAlert size={18}/><div><strong>How percentages are calculated</strong><p>Each 2-hour session counts as 2 attendance units; each 1-hour session counts as 1. Theory and lab units are combined within each subject. Holidays/cancelled dates are excluded.</p></div></div>
            <div className="subject-detail-list">
              {actualStats.map(s => {
                const forecast = forecastStats.find(f=>f.id===s.id)!;
                const remaining = s.pending;
                const minNeeded = Math.max(0, Math.ceil(0.70 * (s.total + remaining) - s.attended));
                return <div className="panel subject-detail" key={s.id}>
                  <div className="subject-detail-top"><div className="subject-name"><span className="subject-dot" style={{background:s.color}}/><div><h3>{s.name}</h3><p>{s.short} · Theory + practical combined where applicable</p></div></div><div className="percent-large">{s.total ? `${round(s.percent)}%` : "—"}</div></div>
                  <div className="progress-track"><div className="progress-fill" style={{width:`${Math.min(100,s.percent)}%`,background:s.color}}/></div>
                  <div className="detail-metrics"><div><strong>{s.attended}</strong><span>Attended units</span></div><div><strong>{s.total}</strong><span>Counted units</span></div><div><strong>{s.pending}</strong><span>Pending units</span></div><div><strong>{minNeeded}</strong><span>Need to attend* </span></div></div>
                  <div className="forecast-line"><span>Projected by 28 Apr using remaining suggested days</span><strong>{round(forecast.percent)}%</strong></div>
                </div>;
              })}
            </div>
            <p className="footnote">* “Need to attend” is the minimum number of currently pending units you must attend to finish at 70%, assuming all other pending units are missed. The projection uses the preloaded plan for unmarked dates.</p>
          </section>
        )}

        {tab === "settings" && (
          <section className="settings-grid">
            <div className="panel">
              <div className="panel-head"><div><h3>Backup & restore</h3><p>Keep your attendance safe and move it between devices.</p></div><Download size={19}/></div>
              <div className="setting-row"><div><strong>Export backup</strong><p>Download your attendance marks and notes as JSON.</p></div><button className="btn btn-secondary" onClick={exportBackup}><Download size={15}/> Export</button></div>
              <div className="setting-row"><div><strong>Import backup</strong><p>Restore a previously exported JSON backup.</p></div><label className="btn btn-secondary upload-btn"><Upload size={15}/> Choose file<input type="file" accept="application/json,.json" onChange={e=>importBackup(e.target.files?.[0])}/></label></div>
              <div className="setting-row danger-row"><div><strong>Reset tracker</strong><p>Delete all recorded attendance and notes from this browser.</p></div><button className="btn btn-danger" onClick={resetAll}><RotateCcw size={15}/> Reset</button></div>
            </div>
            <div className="panel">
              <div className="panel-head"><div><h3>Semester configuration</h3><p>Preloaded academic dates and rules.</p></div><Settings size={19}/></div>
              <InfoRow label="Teaching starts" value="4 January 2027"/>
              <InfoRow label="Midsem exams" value="25 February – 7 March"/>
              <InfoRow label="Midsem break" value="20–28 March (excluded)"/>
              <InfoRow label="Regular classes end" value="28 April 2027"/>
              <InfoRow label="Makeup classes" value="29–30 April (not included)"/>
              <InfoRow label="Endsem theory" value="4–14 May 2027"/>
              <InfoRow label="Storage" value="This browser only (localStorage)"/>
            </div>
            <div className="panel wide-panel">
              <div className="panel-head"><div><h3>Attendance rules</h3><p>Configured from your MCA-AI-2 timetable.</p></div><ShieldCheck size={19}/></div>
              <div className="rules-grid">
                <Rule icon={<BookOpen size={17}/>} title="Theory" text="CSE-CR2 sessions are treated as theory."/>
                <Rule icon={<FlaskConical size={17}/>} title="Labs" text="OS/SIM Lab and DBMS lab are treated as practical sessions."/>
                <Rule icon={<Clock3 size={17}/>} title="Attendance units" text="2-hour session = 2 units; 1-hour session = 1 unit."/>
                <Rule icon={<Dumbbell size={17}/>} title="EAA Sports" text="Thursday block is counted as 2 attendance units."/>
              </div>
            </div>
          </section>
        )}
        <footer className="footer">MCA-AI-2 · NIT Patna <span>Personal tracker · Local browser storage</span></footer>
      </main>
      {toast && <div className="toast"><Check size={16}/>{toast}</div>}
    </div>
  );
}

function StatCard({label,value,detail,icon}:{label:string;value:string;detail:string;icon:React.ReactNode}) {
  return <div className="panel stat-card"><div className="stat-icon">{icon}</div><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>;
}
function SubjectCard({subject}:{subject:any}) {
  const status = subject.total === 0 ? "No marks yet" : subject.percent < 70 ? "Below 70% target" : subject.percent > 75 ? "Above 75% target" : "Within target";
  const tone = subject.total === 0 ? "neutral" : subject.percent < 70 ? "bad" : subject.percent > 75 ? "warn" : "good";
  return <div className="panel subject-card">
    <div className="subject-card-head"><span className="subject-dot" style={{background:subject.color}}/><strong>{subject.short}</strong><span className={`mini-status ${tone}`}>{status}</span></div>
    <div className="subject-card-value">{subject.total ? `${round(subject.percent)}%` : "—"}</div>
    <div className="progress-track"><div className="progress-fill" style={{width:`${Math.min(100,subject.percent)}%`,background:subject.color}}/></div>
    <div className="subject-card-foot"><span>{subject.attended}/{subject.total} units</span><span>{subject.pending} pending</span></div>
  </div>;
}
function DayDetail({day,status,onStatus,note,onNote}:{day:DayEntry;status:DayStatus;onStatus:(d:string,s:DayStatus)=>void;note:string;onNote:(d:string,n:string)=>void}) {
  const totals = SUBJECTS.map(s=>({subject:s,units:unitsFor(day,s.id)})).filter(x=>x.units>0);
  const totalUnits = unitsFor(day);
  return <div className="day-detail">
    <div className="day-detail-title"><div><span className="eyebrow">WHOLE-DAY CHECK-IN</span><h3>{fmtDate(day.date,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h3><p>{day.sessions.length} individual sessions · {totalUnits} attendance units</p></div><span className={`status-pill ${status}`}>{dayStatusLabel(status)}</span></div>
    {day.planned !== "none" && <div className="plan-hint">Suggested plan: <strong>{day.planned === "attend" ? "Attend all" : "Miss all"}</strong>. This is only a suggestion; record what actually happened.</div>}
    <div className="session-list">
      {day.sessions.map((s,i)=><div className="session-row" key={`${s.subject}-${i}`}><span className="session-subject-dot" style={{background:subjectColor(s.subject)}}/><div className="session-main"><strong>{s.label}</strong><span>{s.kind}</span></div><span className="unit-count">{s.units} {s.units===1?"unit":"units"}</span></div>)}
    </div>
    <div className="day-units">{totals.map(x=><div key={x.subject.id}><span>{x.subject.short}</span><strong>{x.units}</strong></div>)}</div>
    <div className="mark-actions">
      <button className={`btn ${status==="attended"?"btn-success":"btn-secondary"}`} onClick={()=>onStatus(day.date,status==="attended"?"unmarked":"attended")}><Check size={15}/> {status==="attended"?"Undo attended":"Attend all"}</button>
      <button className={`btn ${status==="missed"?"btn-danger":"btn-secondary"}`} onClick={()=>onStatus(day.date,status==="missed"?"unmarked":"missed")}><X size={15}/> {status==="missed"?"Undo missed":"Miss all"}</button>
      <button className={`btn ${status==="holiday"?"btn-warning":"btn-ghost"}`} onClick={()=>onStatus(day.date,status==="holiday"?"unmarked":"holiday")}>Exclude day</button>
    </div>
    <label className="note-label">Personal note (optional)<textarea value={note} onChange={e=>onNote(day.date,e.target.value)} placeholder="e.g. Class cancelled, faculty absent, medical leave..."/></label>
  </div>;
}
function InfoRow({label,value}:{label:string;value:string}) {
  return <div className="info-row"><span>{label}</span><strong>{value}</strong></div>;
}
function Rule({icon,title,text}:{icon:React.ReactNode;title:string;text:string}) {
  return <div className="rule"><span>{icon}</span><div><strong>{title}</strong><p>{text}</p></div></div>;
}
function EmptyState({text}:{text:string}) { return <div className="empty-state">{text}</div>; }
