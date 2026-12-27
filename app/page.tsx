"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, Bell, BookOpen, Check, CheckCircle2, Ban, UserX, TriangleAlert,
  CircleHelp, Clock3, FileText, Filter, Headphones, Play, RotateCcw, Square, Volume2,
  LayoutDashboard, LogOut, Menu, Plus, Search, ShieldCheck,
  Sparkles, Users, X, GraduationCap, BarChart3, ClipboardCheck, Moon, Sun, Trash2,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { contentBank, contentTotals } from "@/lib/content-bank";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Role = "owner" | "admin" | "teacher" | "student";
type Level = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
type Question = { prompt: string; options: string[]; answer: string; points: number; kind: "choice" | "text" };
type Exercise = { id: string; title: string; description: string; level: Level; type: "Listening" | "Reading"; passage: string; audio?: string; audioName?: string; audioText?: string; questions: Question[]; published: boolean; due: string; assigned: string[]; created: string };
type Submission = { id: string; exerciseId: string; student: string; answers: string[]; score: number; max: number; submitted: string; feedback: string; graded: boolean };
type User = { id: string; name: string; email: string; role: Role; active: boolean };
type Notice = { id: string; title: string; body: string; date: string; read: boolean; submissionId?: string };
type Store = { exercises: Exercise[]; submissions: Submission[]; users: User[]; notices: Notice[]; activeUser: string };
type Account = { id: string; name: string; email: string; role: Role };
type ModerationNotice = { id: string; kind: "warning" | "kick" | "ban"; message: string };
type ClassGroup = { id: string; name: string; studentIds: string[]; exerciseIds: string[]; createdAt: string };

const levels: Level[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const initial: Store = {
  activeUser: "",
  users: [],
  exercises: [],
  submissions: [],
  notices: [],
};

const navItems: Record<Role, { label: string; icon: typeof LayoutDashboard }[]> = {
  owner: [{ label: "Overview", icon: LayoutDashboard }, { label: "People", icon: Users }, { label: "Classes", icon: GraduationCap }, { label: "Exercises", icon: BookOpen }, { label: "Submissions", icon: ClipboardCheck }, { label: "Reports", icon: BarChart3 }],
  admin: [{ label: "Overview", icon: LayoutDashboard }, { label: "People", icon: Users }, { label: "Classes", icon: GraduationCap }, { label: "Exercises", icon: BookOpen }, { label: "Reports", icon: BarChart3 }],
  teacher: [{ label: "Overview", icon: LayoutDashboard }, { label: "Classes", icon: GraduationCap }, { label: "Exercises", icon: BookOpen }, { label: "Submissions", icon: ClipboardCheck }, { label: "Reports", icon: BarChart3 }],
  student: [{ label: "Overview", icon: LayoutDashboard }, { label: "Listening", icon: Headphones }, { label: "Reading", icon: BookOpen }, { label: "My progress", icon: BarChart3 }],
};
const now = () => new Date().toISOString();
const key = "englr-workspace-v1";

export default function Home() {
  const [data, setData] = useState<Store>(initial);
  const [ready, setReady] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [account, setAccount] = useState<Account | null>(null);
  const [ownerPreviewRole, setOwnerPreviewRole] = useState<Role>("owner");
  const [page, setPage] = useState("Overview");
  const [modal, setModal] = useState<"exercise" | "user" | "notifications" | null>(null);
  const [activeExercise, setActiveExercise] = useState<string | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All levels");
  const [toast, setToast] = useState("");
  const [moderationNotice, setModerationNotice] = useState<ModerationNotice | null>(null);
  const [completion, setCompletion] = useState<{ title: string; score: number; max: number; graded: boolean } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved) as Store;
        setData({
          ...parsed,
          activeUser: "",
          users: (parsed.users ?? []).filter((savedUser) => !savedUser.email?.toLowerCase().endsWith("@englr.local")),
          exercises: (parsed.exercises ?? []).filter((exercise) => exercise.id !== "ex-1" && exercise.id !== "ex-2" && Array.isArray(exercise.questions) && exercise.questions.length >= 8),
        });
      }
    } catch { /* Start with an empty in-memory workspace if browser storage is unavailable. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!supabase) { setAuthChecking(false); return; }
    let alive = true;
    async function restoreAccount(userId: string) {
      const { data: profile, error } = await supabase!.from("profiles").select("id, full_name, role").eq("id", userId).single();
      if (!alive) return;
      if (error || !profile || !["student", "teacher", "admin", "owner"].includes(profile.role)) {
        await supabase!.auth.signOut();
        setAccount(null);
      } else {
        const { data: status } = await supabase!.from("profiles").select("account_status").eq("id", userId).maybeSingle();
        if (status?.account_status === "banned") {
          setModerationNotice({ id: "", kind: "ban", message: "Your account has been banned. Contact an administrator if you think this is a mistake." });
          await supabase!.auth.signOut();
          setAccount(null);
          setAuthChecking(false);
          return;
        }
        const { data: notice } = await supabase!.from("moderation_notices").select("id, kind, message").eq("user_id", userId).is("acknowledged_at", null).order("created_at", { ascending: true }).limit(1).maybeSingle();
        if (notice) setModerationNotice(notice as ModerationNotice);
        const nextAccount: Account = { id: profile.id, name: profile.full_name, email: "", role: profile.role as Role };
        setAccount(nextAccount);
        setData((current) => ({ ...current, activeUser: profile.id, users: [...current.users.filter((candidate) => candidate.id !== profile.id), { id: profile.id, name: profile.full_name, email: "", role: profile.role as Role, active: true }] }));
        if (profile.role === "admin" || profile.role === "owner") {
          const { data: profiles } = await supabase!.from("profiles").select("id, full_name, role").order("created_at", { ascending: true });
          if (alive && profiles) setData((current) => ({ ...current, users: profiles.map((item) => ({ id: item.id, name: item.full_name, email: "", role: item.role as Role, active: true })) }));
        } else if (profile.role === "teacher") {
          const { data: profiles, error: studentLoadError } = await supabase!.from("profiles").select("id, full_name, role").eq("role", "student").order("created_at", { ascending: true });
          if (alive && studentLoadError) setToast("Could not load students. Run the updated supabase/schema.sql so teachers can view student profiles.");
          if (alive && profiles) setData((current) => ({ ...current, users: [
            ...current.users.filter((item) => item.id === userId),
            ...profiles.map((item) => ({ id: item.id, name: item.full_name, email: "", role: item.role as Role, active: true })),
          ] }));
        }
      }
      setAuthChecking(false);
    }
    void supabase.auth.getSession().then(({ data: sessionData }) => {
      if (!alive) return;
      if (sessionData.session) void restoreAccount(sessionData.session.user.id);
      else setAuthChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      if (session) window.setTimeout(() => { if (alive) void restoreAccount(session.user.id); }, 0);
      else { setAccount(null); setAuthChecking(false); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem(key, JSON.stringify(data)); } catch { setToast("Browser storage is full. Clear old workspace data."); } } }, [data, ready]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3000); return () => clearTimeout(t); }, [toast]);

  const user = account ? data.users.find((u) => u.id === account.id) ?? { id: account.id, name: account.name, email: account.email, role: account.role, active: true } : data.users[0] ?? { id: "", name: "Student", email: "", role: "student" as Role, active: true };
  const userRole = account?.role === "owner" ? ownerPreviewRole : account?.role ?? user.role;
  const allExercises = useMemo(() => [...contentBank as Exercise[], ...data.exercises], [data.exercises]);
  const active = allExercises.find((e) => e.id === activeExercise) ?? null;
  const myExercises = useMemo(() => userRole === "student" ? allExercises.filter((e) => e.published && (e.id.startsWith("bank-") || e.assigned.includes(user.id))) : allExercises, [allExercises, user.id, userRole]);
  const mySubs = data.submissions.filter((s) => userRole === "student" ? s.student === user.id : true);
  const totalMax = (e: Exercise) => e.questions.reduce((sum, q) => sum + Number(q.points || 0), 0);
  const completed = (id: string) => data.submissions.some((s) => s.exerciseId === id && s.student === user.id);
  const unread = data.notices.filter((n) => !n.read).length;
  const visibleExercises = myExercises.filter((e) => (filter === "All" || e.type === filter) && (levelFilter === "All levels" || e.level === levelFilter) && `${e.title} ${e.level} ${e.type}`.toLowerCase().includes(query.toLowerCase()));

  function flash(message: string) { setToast(message); }
  function openExerciseForm() {
    setActiveExercise(null);
    setModal("exercise");
  }
  async function authenticate(mode: "sign-in" | "sign-up", values: { name: string; email: string; password: string }) {
    if (!supabase) return { error: "Account sign-in is not configured yet. Add the Supabase URL and publishable key to the app environment." };
    const result = mode === "sign-in"
      ? await supabase.auth.signInWithPassword({ email: values.email, password: values.password })
      : await supabase.auth.signUp({ email: values.email, password: values.password, options: { data: { full_name: values.name } } });
    if (result.error) return { error: result.error.message };
    if (!result.data.session || !result.data.user) return { message: "Check your email to confirm the account, then sign in." };
    const { data: profile, error } = await supabase.from("profiles").select("id, full_name, role").eq("id", result.data.user.id).single();
    if (error || !profile) return { error: "Your account was created, but its profile is not ready yet. Try signing in again shortly." };
    const nextAccount: Account = { id: profile.id, name: profile.full_name, email: result.data.user.email ?? values.email, role: profile.role as Role };
    setAccount(nextAccount);
    setData((current) => ({ ...current, activeUser: nextAccount.id, users: [...current.users.filter((candidate) => candidate.id !== nextAccount.id), { ...nextAccount, active: true }] }));
    return {};
  }
  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setAccount(null); setPage("Overview"); setActiveExercise(null);
  }
  async function moderateUser(target: User, action: "warn" | "ban" | "kick" | "promote", role?: Role) {
    if (!supabase) return;
    const message = action === "warn" ? window.prompt(`Write a warning for ${target.name}:`) : action === "kick" ? window.prompt(`Message for ${target.name} before signing them out:`, "An administrator asked you to sign out.") : undefined;
    if ((action === "warn" || action === "kick") && !message?.trim()) return;
    if ((action === "ban" || action === "kick") && !window.confirm(`Are you sure you want to ${action} ${target.name}?`)) return;
    const { data: sessionData } = await supabase.auth.getSession();
    const response = await fetch("/api/admin/moderate", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session?.access_token ?? ""}` }, body: JSON.stringify({ userId: target.id, action, message, role }) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) { flash(result.error ?? "Could not update this account."); return; }
    if (action === "promote" && role) setData((current) => ({ ...current, users: current.users.map((candidate) => candidate.id === target.id ? { ...candidate, role } : candidate) }));
    if (action === "ban") setData((current) => ({ ...current, users: current.users.map((candidate) => candidate.id === target.id ? { ...candidate, active: false } : candidate) }));
    flash(action === "promote" ? `${target.name} is now ${role}.` : action === "warn" ? `Warning sent to ${target.name}.` : `${target.name} was ${action === "ban" ? "banned" : "kicked"}.`);
  }
  async function exitModerationNotice() {
    if (moderationNotice?.id && supabase) await supabase.from("moderation_notices").update({ acknowledged_at: now() }).eq("id", moderationNotice.id);
    const shouldSignOut = moderationNotice?.kind === "kick" || moderationNotice?.kind === "ban";
    setModerationNotice(null);
    if (shouldSignOut) await signOut();
  }
  function submitExercise() {
    if (!active) return;
    if (answers.length < active.questions.length || answers.some((a) => !a.trim())) { flash("Answer every question before submitting."); return; }
    const score = active.questions.reduce((sum, q, i) => sum + (answers[i]?.trim().toLowerCase() === q.answer.trim().toLowerCase() ? Number(q.points) : 0), 0);
    const max = totalMax(active);
    const submission: Submission = { id: crypto.randomUUID(), exerciseId: active.id, student: user.id, answers, score, max, submitted: now(), feedback: "", graded: active.questions.every((q) => q.kind !== "text") };
    const teachers = data.users.filter((u) => u.role === "teacher");
    const noticeList = teachers.map((t) => ({ id: crypto.randomUUID(), title: "New student submission", body: `${user.name} submitted “${active.title}” · ${active.type} · ${active.level} · ${submission.graded ? `${score}/${max} points` : "Awaiting grading"}`, date: now(), read: false, submissionId: submission.id }));
    setData((d) => ({ ...d, submissions: [submission, ...d.submissions], notices: [...noticeList, ...d.notices] }));
    setAnswers([]); setActiveExercise(null); setPage("Overview");
    setCompletion({ title: active.title, score, max, graded: submission.graded });
    flash(submission.graded ? `Submitted · ${score}/${max} points` : "Submitted · awaiting teacher grading");
  }
  function createExercise(form: FormData) {
    const type = String(form.get("type")) as Exercise["type"];
    const title = String(form.get("title") ?? "").trim();
    const passage = String(form.get("passage") ?? "").trim();
    const questions = Array.from({ length: 12 }, (_, index) => {
      const prompt = String(form.get(`question${index + 1}`) ?? "").trim();
      const answer = String(form.get(`answer${index + 1}`) ?? "").trim();
      const suppliedOptions = String(form.get(`options${index + 1}`) ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      const options = suppliedOptions.length ? Array.from(new Set([answer, ...suppliedOptions])) : [answer];
      if (options.length > 1) {
        const correctPosition = (index + 1) % options.length;
        const distractors = options.filter((option) => option !== answer);
        distractors.splice(correctPosition, 0, answer);
        return { prompt, answer, options: distractors, points: 1, kind: "choice" as const };
      }
      return { prompt, answer, options, points: 1, kind: "text" as const };
    });
    if (!title || !passage || questions.some((question) => !question.prompt || !question.answer)) { flash("Add a passage and all 12 questions with their answers."); return; }
    const ex: Exercise = { id: crypto.randomUUID(), title, description: String(form.get("description") ?? "").trim(), level: String(form.get("level")) as Level, type, passage, ...(type === "Listening" ? { audioText: passage } : {}), questions, published: form.get("publish") === "on", due: String(form.get("due") ?? ""), assigned: data.users.filter((u) => u.role === "student").map((u) => u.id), created: now() };
    setData((d) => ({ ...d, exercises: [ex, ...d.exercises] })); setModal(null); setPage("Exercises"); flash(ex.published ? "Exercise published and assigned to students." : "Draft saved.");
  }
  async function createUser(form: FormData) {
    const name = String(form.get("name") ?? "").trim(); const email = String(form.get("email") ?? "").trim();
    if (!name || !email) { flash("Name and email are required."); return; }
    if (!supabase) { flash("Account invitations need Supabase configured."); return; }
    const role = String(form.get("role")) as "student" | "teacher";
    const { data: sessionData } = await supabase.auth.getSession();
    const response = await fetch("/api/admin/invite", { method: "POST", headers: { "Content-Type": "application/json", ...(sessionData.session ? { Authorization: `Bearer ${sessionData.session.access_token}` } : {}) }, body: JSON.stringify({ name, email, role }) });
    const result = await response.json() as { id?: string; error?: string };
    if (!response.ok || !result.id) { flash(result.error ?? "Could not invite this account."); return; }
    const next: User = { id: result.id, name, email, role, active: true };
    setData((d) => ({ ...d, users: [...d.users, next] })); setModal(null); flash(`Invitation sent to ${email}. They can set their own password from the email.`);
  }
  function markRead(id?: string) { setData((d) => ({ ...d, notices: d.notices.map((n) => id ? n.id === id ? { ...n, read: true } : n : { ...n, read: true }) })); }
  function setFeedback(id: string, feedback: string, score?: number) { setData((d) => ({ ...d, submissions: d.submissions.map((s) => s.id === id ? { ...s, feedback, ...(score === undefined ? {} : { score: Math.max(0, Math.min(s.max, score)) }), graded: true } : s) })); }
  function deleteExercise(id: string) { setData((d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== id), submissions: d.submissions.filter((s) => s.exerciseId !== id) })); flash("Exercise and its workspace submissions were removed."); }

  const roleLabel = userRole[0].toUpperCase() + userRole.slice(1);
  const title = active ? active.title : page;
  if (authChecking || !ready) return <div className="grid min-h-screen place-items-center bg-[#f6f7fb] px-5"><div className="loading-card">Checking your account…</div></div>;
  if (!supabaseConfigured) return <AccountSetup />;
  if (!account) return <>{moderationNotice && <ModerationPopup notice={moderationNotice} onExit={() => void exitModerationNotice()} />}<AuthScreen onAuthenticate={authenticate} /></>;
  return <div className="min-h-screen bg-[#f6f7fb] text-[#1e2438]">
    <aside className="sidebar fixed inset-y-0 left-0 z-30 flex w-[250px] flex-col border-r border-[#e8eaf2] bg-white px-4">
      <div className="flex h-[78px] items-center px-2"><Logo /></div>
      <div className="mb-5 rounded-2xl bg-[#f5f5ff] px-3 py-3">
        <div className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.13em] text-[#7476d9]"><span className="h-2 w-2 rounded-full bg-[#7476d9]" /> Local workspace</div>
        <p className="text-[11px] leading-4 text-[#7d8298]">Changes are saved in this browser.</p>
      </div>
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.13em] text-[#a1a5b5]">Workspace</p>
      <nav className="space-y-1">{navItems[userRole].map(({ label, icon: Icon }) => <button key={label} onClick={() => { setPage(label); setActiveExercise(null); }} className={`nav-link ${page === label && !active ? "selected" : ""}`}><Icon size={18} strokeWidth={1.9} />{label}{label === "Submissions" && data.submissions.filter((s) => !s.graded).length > 0 && <span className="ml-auto rounded-full bg-[#fff2df] px-2 py-0.5 text-[10px] text-[#b96b16]">{data.submissions.filter((s) => !s.graded).length}</span>}</button>)}</nav>
      <div className="mt-auto border-t border-[#eceef4] py-4">
        <div className="mb-4 flex items-center gap-3 px-2"><div className="avatar">{user.name.split(" ").map((n) => n[0]).join("")}</div><div className="min-w-0"><p className="truncate text-sm font-bold">{user.name}</p><p className="text-xs text-[#969bad]">{roleLabel} account</p></div></div>
        <button aria-label="Sign out" title="Sign out" className="nav-link" onClick={() => void signOut()}><LogOut size={17} />Sign out</button>
      </div>
    </aside>
    <main className="min-h-screen pl-[250px]">
      <header className="sticky top-0 z-20 flex h-[78px] items-center justify-between border-b border-[#e8eaf2] bg-white/90 px-8 backdrop-blur">
        <div className="flex items-center gap-3"><h1 className="text-[19px] font-bold tracking-[-.02em]">{active ? "Exercise" : page}</h1><span className="hidden items-center gap-2 rounded-md bg-[#f2f3f8] px-2 py-1 text-[10px] font-semibold text-[#858a9f] sm:flex"><Logo compact/><span>ENGLR / {roleLabel}</span></span></div>
        <div className="flex items-center gap-3"><label className="relative hidden md:block"><Search size={15} className="absolute left-3 top-2.5 text-[#a0a4b3]"/><input aria-label="Search exercises" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search anything..." className="h-9 w-52 rounded-xl border border-[#e9ebf1] bg-[#fbfbfd] pl-9 pr-3 text-xs outline-none focus:border-[#8585e8]"/></label>
          <ThemeToggle />
          <button aria-label="Notifications" onClick={() => setModal("notifications")} className="relative grid h-9 w-9 place-items-center rounded-xl border border-[#e9ebf1] text-[#6f748b] hover:bg-[#f8f8fc]"><Bell size={17}/>{unread > 0 && <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#e96c7b] px-1 text-[9px] font-bold text-white">{unread}</span>}</button>
          {account.role === "owner" ? <label className="flex items-center gap-2 rounded-xl border border-[#e9ebf1] bg-white px-3 py-2"><ShieldCheck size={14} className="text-[#6567d8]"/><span className="text-[10px] font-bold text-[#888da0]">OWNER PREVIEW</span><select aria-label="Preview account role" value={ownerPreviewRole} onChange={(event) => setOwnerPreviewRole(event.target.value as Role)} className="bg-transparent text-xs font-bold capitalize outline-none"><option value="owner">Owner</option><option value="admin">Admin</option><option value="teacher">Teacher</option><option value="student">Student</option></select></label> : <div className="flex items-center gap-2 rounded-xl border border-[#e9ebf1] bg-white px-3 py-2"><ShieldCheck size={14} className="text-[#6567d8]"/><span className="text-xs font-bold capitalize">{userRole} account</span></div>}
        </div>
      </header>
      <div className="mx-auto max-w-[1400px] px-8 py-7">
        {!ready ? <div className="loading-card">Loading your ENGLR workspace…</div> : active ? <ExerciseRunner exercise={active} answers={answers} setAnswers={setAnswers} onBack={() => setActiveExercise(null)} onSubmit={submitExercise} /> : page === "Overview" ? <Overview role={userRole} user={user} exercises={myExercises} submissions={mySubs} users={data.users} onOpen={(e) => { setActiveExercise(e.id); setAnswers([]); }} onNavigate={setPage} onCreate={() => setModal(userRole === "admin" || userRole === "owner" ? "user" : "exercise")} /> : page === "Exercises" || page === "Listening" || page === "Reading" ? <section><PageHeading title={userRole === "student" ? `${page} practice` : "Exercise library"} subtitle={userRole === "student" ? "Choose a CEFR level and start practising. Listening activities include spoken audio." : "Create, publish, and manage your learning activities."} action={userRole !== "student" ? <button type="button" className="primary-btn" onClick={openExerciseForm}><Plus size={16}/>New exercise</button> : null}/><div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{levels.map((level) => <div key={level} className="rounded-xl border border-[#e9ebf1] bg-white px-3 py-2"><b className="text-xs">{level}</b><span className="mt-1 block text-[10px] text-[#8c91a3]">{contentBank.filter((exercise) => exercise.level === level && (page === "Listening" || page === "Reading" ? exercise.type === page : true)).length} activities</span></div>)}</div><div className="toolbar"><div className="flex flex-wrap items-center gap-2"><Filter size={15} className="text-[#9599aa]"/><select aria-label="Filter by activity type" value={filter} onChange={(e) => setFilter(e.target.value)} className="filter-select"><option>All</option><option>Listening</option><option>Reading</option></select><select aria-label="Filter by CEFR level" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="filter-select"><option>All levels</option>{levels.map((level) => <option key={level}>{level}</option>)}</select></div><span className="text-xs text-[#999eae]">{visibleExercises.filter((e) => page === "Listening" ? e.type === "Listening" : page === "Reading" ? e.type === "Reading" : true).length} exercises</span></div><div className="exercise-grid">{visibleExercises.filter((e) => page === "Listening" ? e.type === "Listening" : page === "Reading" ? e.type === "Reading" : true).map((e) => <ExerciseCard key={e.id} exercise={e} done={completed(e.id)} onOpen={() => { setActiveExercise(e.id); setAnswers([]); }} onDelete={userRole !== "student" && !e.id.startsWith("bank-") ? () => deleteExercise(e.id) : undefined}/>)}</div>{visibleExercises.length === 0 && <Empty title="No exercises found" description="Try another search or filter, or create a new exercise."/>}</section> : page === "Submissions" ? <SubmissionsPage submissions={data.submissions} exercises={allExercises} users={data.users} onFeedback={setFeedback} /> : page === "My students" || page === "People" ? <PeoplePage users={data.users} role={userRole} onAdd={() => setModal("user")} onModerate={(target, action, role) => void moderateUser(target, action, role)} /> : page === "Classes" ? <ClassesPage users={data.users} exercises={allExercises} submissions={data.submissions} /> : <ReportsPage submissions={mySubs} exercises={allExercises} users={data.users} role={userRole} />}
      </div>
      <footer className="flex items-center justify-center gap-2 px-8 pb-6 text-center text-[10px] text-[#a5a8b6]"><Logo compact/><span>ENGLR · English learning workspace · Local browser data</span></footer>
    </main>
    {modal === "exercise" && <Modal title="Create an exercise" onClose={() => setModal(null)}><ExerciseForm onSubmit={createExercise} /></Modal>}
    {modal === "user" && <Modal title="Add a workspace user" onClose={() => setModal(null)}><UserForm onSubmit={createUser} /></Modal>}
    {modal === "notifications" && <Modal title="Notifications" onClose={() => setModal(null)}><div className="mb-4 flex justify-end"><button className="text-xs font-semibold text-[#6567d8]" onClick={() => markRead()}>Mark all as read</button></div><div className="space-y-2">{data.notices.length ? data.notices.map((n) => <button key={n.id} onClick={() => { markRead(n.id); setModal(null); setPage("Submissions"); }} className={`notice-row ${n.read ? "opacity-70" : ""}`}><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${n.read ? "bg-[#cdd0dc]" : "bg-[#6466dc]"}`}/><span className="flex-1"><b className="block text-sm">{n.title}</b><span className="mt-1 block text-xs leading-5 text-[#777c91]">{n.body}</span><span className="mt-2 block text-[10px] text-[#a2a6b5]">{new Date(n.date).toLocaleString()}</span></span><ArrowRight size={15} className="text-[#a3a6b4]"/></button>) : <Empty title="All caught up" description="New submission notifications will appear here."/>}</div></Modal>}
    {completion && <Modal title="Exercise complete" onClose={() => setCompletion(null)}><div className="py-3 text-center"><span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#e8f8f2] text-[#32a982]"><CheckCircle2 size={28}/></span><h3 className="mt-4 text-lg font-bold">{completion.title}</h3><p className="mt-2 text-3xl font-bold text-[#6264d9]">{completion.score} / {completion.max}</p><p className="mt-1 text-sm text-[#858a9c]">{Math.round(completion.score / Math.max(completion.max, 1) * 100)}%</p><p className="mt-4 text-xs leading-5 text-[#858a9c]">{completion.graded ? "Your score is ready." : "Your answers were submitted. Your teacher will review the typed answers and confirm your score."}</p><button className="primary-btn mt-5 w-full justify-center" onClick={() => setCompletion(null)}>Continue</button></div></Modal>}
    {moderationNotice && <ModerationPopup notice={moderationNotice} onExit={() => void exitModerationNotice()} />}
    {toast && <div role="status" className="toast"><CheckCircle2 size={17}/>{toast}<button aria-label="Dismiss notification" onClick={() => setToast("")}><X size={15}/></button></div>}
  </div>;
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("englr-theme") === "dark";
    document.documentElement.dataset.theme = saved ? "dark" : "light";
    setDark(saved);
  }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("englr-theme", next ? "dark" : "light");
  }
  return <button type="button" onClick={toggle} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Dark mode" : "Light mode"} className="theme-toggle">{dark ? <Moon size={18}/> : <Sun size={18}/>}</button>;
}

function AccountSetup() {
  return <main className="grid min-h-screen place-items-center bg-[#f6f7fb] px-5 py-10 text-[#1e2438]"><section className="w-full max-w-xl rounded-3xl border border-[#e8eaf2] bg-white p-7 shadow-sm"><div className="mb-6 flex items-center gap-3"><Logo/><span className="rounded-full bg-[#fff4e5] px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-[#a76a20]">Setup needed</span><span className="ml-auto"><ThemeToggle/></span></div><h1 className="text-2xl font-bold">Set up secure accounts</h1><p className="mt-2 text-sm leading-6 text-[#777d91]">ENGLR now uses Supabase email and password sign-in. Passwords are entered in the app and handled by Supabase; don’t send passwords in chat.</p><ol className="mt-5 list-decimal space-y-3 pl-5 text-sm leading-6 text-[#555b70]"><li>Create a Supabase project and add the URL and publishable key from <code>.env.example</code> to local and Render environment variables.</li><li>Keep <code>SUPABASE_SECRET_KEY</code> server-only. Never add its value to a <code>NEXT_PUBLIC_</code> variable.</li><li>Run <code>supabase/schema.sql</code> in the Supabase SQL editor. Sign up your owner account, then promote it to owner using the SQL example at the bottom of the file.</li></ol><p className="mt-5 rounded-xl bg-[#f4f5ff] p-3 text-xs leading-5 text-[#686a9a]">After setup, new sign-ups are students. The owner invites teachers and students; each invitee sets their own password from the email invite.</p></section></main>;
}

function AuthScreen({ onAuthenticate }: { onAuthenticate: (mode: "sign-in" | "sign-up", values: { name: string; email: string; password: string }) => Promise<{ error?: string; message?: string }> }) {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  async function submit(form: FormData) {
    setPending(true); setError(""); setFeedback("");
    try {
      const result = await onAuthenticate(mode, { name: String(form.get("name") ?? "").trim(), email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? "") });
      if (result.error) setError(result.error);
      if (result.message) setFeedback(result.message);
    } catch { setError("Could not reach the account service. Check your connection and try again."); }
    finally { setPending(false); }
  }
  return <main className="grid min-h-screen place-items-center bg-[#f6f7fb] px-5 py-10 text-[#1e2438]"><section className="w-full max-w-md rounded-3xl border border-[#e8eaf2] bg-white p-7 shadow-sm"><div className="mb-7"><div className="flex items-center justify-between"><Logo/><ThemeToggle/></div><p className="mt-5 text-[10px] font-bold uppercase tracking-[.14em] text-[#6567d8]">ENGLISH LEARNING WORKSPACE</p><h1 className="mt-2 text-2xl font-bold">{mode === "sign-in" ? "Sign in to ENGLR" : "Create a student account"}</h1><p className="mt-1 text-sm text-[#858a9c]">{mode === "sign-in" ? "Use the email and password for your account." : "New accounts start as students. An admin assigns teacher access."}</p></div><form action={submit} className="space-y-4">{mode === "sign-up" && <label className="form-label">Full name<input autoComplete="name" required name="name" className="form-input" placeholder="Your name"/></label>}<label className="form-label">Email<input autoComplete="email" required name="email" type="email" className="form-input" placeholder="you@example.com"/></label><label className="form-label">Password<input autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required minLength={8} name="password" type="password" className="form-input" placeholder="At least 8 characters"/></label>{error && <p role="alert" className="rounded-xl bg-[#fff1f1] p-3 text-xs leading-5 text-[#b4525d]">{error}</p>}{feedback && <p role="status" className="rounded-xl bg-[#edf9f3] p-3 text-xs leading-5 text-[#327d5c]">{feedback}</p>}<button disabled={pending} className="primary-btn w-full justify-center disabled:opacity-60">{pending ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create student account"}</button></form><button onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setError(""); setFeedback(""); }} className="mt-5 w-full text-center text-xs font-semibold text-[#6567d8]">{mode === "sign-in" ? "New here? Create an account" : "Already have an account? Sign in"}</button></section></main>;
}

function PageHeading({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) { return <div className="page-heading mb-6 flex items-end justify-between gap-4"><div className="min-w-0"><h2 className="text-2xl font-bold tracking-[-.035em]">{title}</h2><p className="mt-1.5 text-sm text-[#858a9d]">{subtitle}</p></div>{action}</div>; }
function Metric({ label, value, hint, icon: Icon, color }: { label: string; value: string | number; hint: string; icon: typeof Activity; color: string }) { return <div className="metric-card"><div className="flex items-start justify-between"><span className="text-xs font-semibold text-[#858a9e]">{label}</span><span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}><Icon size={17}/></span></div><div className="mt-3 flex items-end justify-between"><b className="text-[27px] leading-none tracking-[-.04em]">{value}</b><span className="text-[10px] font-semibold text-[#858a9c]">{hint}</span></div></div>; }
function Overview({ role, user, exercises, submissions, users, onOpen, onNavigate, onCreate }: { role: Role; user: User; exercises: Exercise[]; submissions: Submission[]; users: User[]; onOpen: (e: Exercise) => void; onNavigate: (p: string) => void; onCreate: () => void }) {
  const avg = submissions.length ? Math.round(submissions.reduce((n, s) => n + (s.max ? s.score / s.max * 100 : 0), 0) / submissions.length) : 0;
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Baku", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const assignedStudents = users.filter((u) => u.role === "student");
  return <><div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.14em] text-[#6567d8]"><Sparkles size={13}/> {role === "student" ? "YOUR LEARNING SPACE" : `${role} workspace`}</div><h2 className="text-[29px] font-bold tracking-[-.04em]">{greeting}, {user.name.split(" ")[0]} <span className="wave">✦</span></h2><p className="mt-1.5 text-sm text-[#84899c]">{role === "student" ? "Ready-made reading and listening practice is ready to start." : "Here is what’s happening in your ENGLR workspace."}</p></div><button className="secondary-btn" onClick={() => onNavigate(role === "student" ? "My progress" : role === "admin" ? "People" : "Submissions")}><Activity size={15}/>View activity</button></div>
    {role === "student" && <section className="mb-6 grid gap-4 md:grid-cols-2"><button onClick={() => onNavigate("Reading")} className="group flex min-h-[150px] items-center justify-between rounded-2xl border border-[#e8e9fb] bg-gradient-to-br from-white to-[#f2f2ff] p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span><span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-[#e8e8ff] text-[#6264d4]"><BookOpen size={20}/></span><b className="block text-lg">Reading library</b><span className="mt-1 block text-sm text-[#858a9c]">{contentTotals.reading} ready-made activities · 12 questions each</span><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#6264d4]">Browse reading <ArrowRight size={13}/></span></span><span className="text-3xl font-bold tracking-tight text-[#d0d1fa]">{contentTotals.reading}</span></button><button onClick={() => onNavigate("Listening")} className="group flex min-h-[150px] items-center justify-between rounded-2xl border border-[#e4eefb] bg-gradient-to-br from-white to-[#eef7ff] p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><span><span className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-[#e3f1ff] text-[#4685c8]"><Headphones size={20}/></span><b className="block text-lg">Listening library</b><span className="mt-1 block text-sm text-[#858a9c]">{contentTotals.listening} spoken activities · 12 questions each</span><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#4685c8]">Browse listening <ArrowRight size={13}/></span></span><span className="text-3xl font-bold tracking-tight text-[#cde4fc]">{contentTotals.listening}</span></button></section>}
    <div className="metric-grid">{role === "student" ? <><Metric label="Assigned exercises" value={exercises.length} hint="in your library" icon={BookOpen} color="bg-[#efefff] text-[#6567d8]"/><Metric label="Completed" value={submissions.length} hint={`${Math.max(0, exercises.length - submissions.length)} to go`} icon={CheckCircle2} color="bg-[#e8f8f2] text-[#32a982]"/><Metric label="Average score" value={submissions.length ? `${avg}%` : "—"} hint="from submitted work" icon={BarChart3} color="bg-[#fff3e8] text-[#e99a4b]"/></> : role === "teacher" ? <><Metric label="Students" value={assignedStudents.length} hint="in workspace" icon={Users} color="bg-[#efefff] text-[#6567d8]"/><Metric label="Submissions" value={submissions.length} hint="received" icon={ClipboardCheck} color="bg-[#e8f8f2] text-[#32a982]"/><Metric label="Awaiting grading" value={submissions.filter((s) => !s.graded).length} hint="need review" icon={Clock3} color="bg-[#fff3e8] text-[#e99a4b]"/></> : <><Metric label="Teachers" value={users.filter((u) => u.role === "teacher").length} hint="active accounts" icon={GraduationCap} color="bg-[#efefff] text-[#6567d8]"/><Metric label="Students" value={assignedStudents.length} hint="active accounts" icon={Users} color="bg-[#e8f8f2] text-[#32a982]"/><Metric label="Exercises" value={exercises.length} hint={`${submissions.length} submissions`} icon={BookOpen} color="bg-[#fff3e8] text-[#e99a4b]"/></>}</div>
    <div className="dashboard-columns"><section className="panel"><div className="panel-heading"><div><h3>Continue learning</h3><p>{role === "student" ? "Your assigned exercises" : "Recently available exercises"}</p></div><button className="text-link" onClick={() => onNavigate(role === "student" ? "Listening" : "Exercises")}>View library <ArrowRight size={14}/></button></div>{exercises.length ? <div className="space-y-2">{exercises.slice(0, 4).map((e) => <ExerciseRow key={e.id} exercise={e} onClick={() => onOpen(e)} done={submissions.some((s) => s.exerciseId === e.id && s.student === user.id)}/>)}</div> : <Empty title="Nothing assigned yet" description="Your teacher’s published exercises will show here."/>}</section>
    <section className="panel"><div className="panel-heading"><div><h3>{role === "student" ? "Recent results" : role === "teacher" ? "Latest submissions" : "Quick actions"}</h3><p>{role === "student" ? "Your latest learning activity" : "Keep your workspace moving"}</p></div><span className="tiny-icon"><ArrowDownRight size={16}/></span></div>{role === "student" ? submissions.length ? <div className="space-y-2">{submissions.slice(0, 4).map((s) => { const ex = exercises.find((e) => e.id === s.exerciseId); return <div key={s.id} className="result-row"><div className="small-icon">{ex?.type === "Listening" ? <Headphones size={16}/> : <FileText size={16}/>}</div><div className="min-w-0 flex-1"><b>{ex?.title ?? "Exercise"}</b><span>{ex?.type} · {new Date(s.submitted).toLocaleDateString()}</span></div><strong className="text-[#6567d8]">{s.graded ? `${Math.round(s.score / Math.max(s.max, 1) * 100)}%` : "Review"}</strong></div>})}</div> : <Empty title="No results yet" description="Complete an exercise to see your progress here."/> : <div className="quick-actions">{role === "teacher" ? <><button onClick={onCreate}><span className="quick-icon purple"><Plus size={17}/></span><span><b>Create an exercise</b><small>Build and assign practice</small></span><ArrowRight size={15}/></button><button onClick={() => onNavigate("Submissions")}><span className="quick-icon green"><ClipboardCheck size={17}/></span><span><b>Review submissions</b><small>See student answers and scores</small></span><ArrowRight size={15}/></button></> : <><button onClick={onCreate}><span className="quick-icon purple"><Plus size={17}/></span><span><b>Add a user</b><small>Create a local workspace profile</small></span><ArrowRight size={15}/></button><button onClick={() => onNavigate("Reports")}><span className="quick-icon green"><BarChart3 size={17}/></span><span><b>Open reports</b><small>Review workspace activity</small></span><ArrowRight size={15}/></button></>}</div>}</section></div>
  </>;
}
function ExerciseRow({ exercise, onClick, done }: { exercise: Exercise; onClick: () => void; done: boolean }) { return <button onClick={onClick} className="exercise-row"><span className={`small-icon ${exercise.type === "Listening" ? "blue-icon" : "green-icon"}`}>{exercise.type === "Listening" ? <Headphones size={17}/> : <BookOpen size={17}/>}</span><span className="min-w-0 flex-1 text-left"><b>{exercise.title}</b><span>{exercise.type} <i/> {exercise.level} · {exercise.questions.length} questions</span></span>{done ? <span className="status-done"><Check size={12}/> Done</span> : <span className="status-open">Start <ArrowRight size={13}/></span>}</button>; }
function ExerciseCard({ exercise, done, onOpen, onDelete }: { exercise: Exercise; done: boolean; onOpen: () => void; onDelete?: () => void }) { return <article className="exercise-card"><button className={`exercise-art ${exercise.type === "Listening" ? "art-audio" : "art-reading"}`} onClick={onOpen} aria-label={`Open ${exercise.title}`}><span className="art-badge">{exercise.type}</span><span className="art-symbol">{exercise.type === "Listening" ? <Headphones size={28}/> : <BookOpen size={28}/>}</span><span className="art-level">{exercise.level}</span></button><div className="p-4"><div className="mb-2 flex items-center justify-between"><span className="eyebrow">{exercise.level} LEVEL</span>{done ? <span className="status-done"><Check size={12}/> Complete</span> : <span className="status-open">{exercise.questions.length} questions</span>}</div><h3 className="line-clamp-1 text-[15px] font-bold">{exercise.title}</h3><p className="mt-1 line-clamp-2 min-h-[34px] text-xs leading-[17px] text-[#9296a7]">{exercise.description || "A short practice activity to build your English skills."}</p><div className="mt-4 flex items-center justify-between border-t border-[#f0f1f5] pt-3"><span className="text-[10px] text-[#9ca0af]">{exercise.due ? `Due ${exercise.due}` : `${exercise.questions.reduce((n, q) => n + q.points, 0)} points`}</span><button onClick={onOpen} className="card-open">{done ? "Review" : "Open exercise"}<ArrowRight size={13}/></button></div>{onDelete && <button onClick={onDelete} className="mt-3 text-[10px] text-[#bd6b74] hover:underline">Delete exercise</button>}</div></article>; }
function ExerciseRunner({ exercise, answers, setAnswers, onBack, onSubmit }: { exercise: Exercise; answers: string[]; setAnswers: (a: string[]) => void; onBack: () => void; onSubmit: () => void }) { return <div className="mx-auto max-w-[850px]"><button onClick={onBack} className="mb-5 text-xs font-semibold text-[#777c91] hover:text-[#5557d6]">← Back to exercises</button><div className="runner-top"><div><span className="eyebrow">{exercise.type} · {exercise.level}</span><h2 className="mt-2 text-2xl font-bold tracking-[-.03em]">{exercise.title}</h2><p className="mt-1 text-sm text-[#858a9c]">{exercise.description}</p></div><span className="rounded-full bg-[#f1f1ff] px-3 py-1.5 text-xs font-bold text-[#6466d8]">{exercise.questions.length} questions</span></div>{exercise.type === "Listening" ? <div className="audio-panel"><div className="flex items-center gap-3"><span className="audio-orb"><Headphones size={19}/></span><div className="min-w-0 flex-1"><b className="text-sm">Listening audio</b><p className="mt-1 text-xs text-[#9296a8]">Play the spoken passage, then answer the questions.</p></div></div><SpeechPlayer text={exercise.audioText || exercise.passage}/></div> : <div className="passage-panel"><span className="eyebrow">READING PASSAGE</span><p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-[#53596d]">{exercise.passage || "No reading passage has been added to this exercise."}</p></div>}<div className="space-y-3">{exercise.questions.map((q, i) => <div key={i} className="question-card"><div className="mb-4 flex items-start gap-3"><span className="question-number">{String(i + 1).padStart(2, "0")}</span><div className="flex-1"><h3 className="text-sm font-bold leading-6">{q.prompt}</h3><span className="text-[10px] text-[#a0a4b2]">{q.points} {q.points === 1 ? "point" : "points"}</span></div></div>{q.kind === "choice" && q.options.length > 1 ? <div className="grid gap-2 sm:grid-cols-2">{q.options.map((option) => <button key={option} onClick={() => { const next = [...answers]; next[i] = option; setAnswers(next); }} className={`answer-option ${answers[i] === option ? "answer-selected" : ""}`}><span className="answer-dot">{answers[i] === option && <span/>}</span>{option}</button>)}</div> : <input className="form-input" value={answers[i] ?? ""} onChange={(e) => { const next = [...answers]; next[i] = e.target.value; setAnswers(next); }} placeholder="Type your answer"/>}</div>)}</div><div className="mt-5 flex justify-end"><button onClick={onSubmit} className="primary-btn">Submit answers <ArrowRight size={15}/></button></div></div>; }

function SpeechPlayer({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => () => { if (typeof window !== "undefined") window.speechSynthesis?.cancel(); }, []);
  function play() {
    if (!("speechSynthesis" in window)) { setMessage("Spoken audio is unavailable in this browser. Try Chrome or Edge."); return; }
    window.speechSynthesis.cancel();
    const englishVoices = window.speechSynthesis.getVoices()
      .filter((voice) => /^en(-|_)/i.test(voice.lang))
      .sort((a, b) => Number(b.localService) - Number(a.localService));
    const voices = englishVoices.length ? englishVoices : window.speechSynthesis.getVoices();
    const female = voices.find((voice) => /female|woman|samantha|jenny|zira|aria|susan|karen|tessa|victoria/i.test(voice.name));
    const elder = voices.find((voice) => voice !== female && /elder|older|grand|daniel|arthur|george|thomas|david/i.test(voice.name));
    const otherVoices = voices.filter((voice) => voice !== female && voice !== elder);
    const cast = Array.from(new Map([female ?? voices[0], elder ?? otherVoices[0], ...otherVoices].filter((voice): voice is SpeechSynthesisVoice => Boolean(voice)).map((voice) => [voice.voiceURI, voice])).values());
    const parts = text.split(/(?=^(?:Host|[A-Z][a-z]+): )/gm).filter(Boolean);
    const speakerOrder = new Map<string, number>();
    let partIndex = 0;
    setMessage(""); setSpeaking(true);
    const speakNext = () => {
      if (partIndex >= parts.length) { setSpeaking(false); return; }
      const part = parts[partIndex++];
      const speaker = part.match(/^([A-Z][a-z]+): /)?.[1];
      let voiceIndex = 0;
      if (speaker) {
        if (!speakerOrder.has(speaker)) speakerOrder.set(speaker, speakerOrder.size);
        voiceIndex = speakerOrder.get(speaker)!;
      }
      const utterance = new SpeechSynthesisUtterance(part);
      utterance.lang = "en-US";
      utterance.rate = 0.86;
      utterance.volume = 1;
      if (cast.length) {
        utterance.voice = cast[voiceIndex % cast.length];
      }
      // Keep speakers distinguishable even on phones that only expose one voice.
      utterance.pitch = speaker ? (voiceIndex % 3 === 0 ? 0.86 : voiceIndex % 3 === 1 ? 1.18 : 1.02) : 1;
      utterance.onend = speakNext;
      utterance.onerror = () => { setSpeaking(false); setMessage("Audio could not start. Check that this browser has an English voice available."); };
      window.speechSynthesis.speak(utterance);
    };
    speakNext();
  }
  function stop() { window.speechSynthesis?.cancel(); setSpeaking(false); }
  return <div className="mt-4"><div className="flex flex-wrap gap-2"><button onClick={play} className="primary-btn"><Play size={15}/>{speaking ? "Play again" : "Play audio"}</button><button onClick={stop} className="secondary-btn"><Square size={13}/>Stop</button><button onClick={play} aria-label="Replay listening audio" className="secondary-btn"><RotateCcw size={14}/>Replay</button></div><p className="mt-2 flex items-center gap-1.5 text-[10px] text-[#979bad]"><Volume2 size={12}/> Clear, slower audio with automatic speaker voices</p>{message && <p role="status" className="mt-2 text-xs text-[#b45f68]">{message}</p>}</div>;
}

function SubmissionsPage({ submissions, exercises, users, onFeedback }: { submissions: Submission[]; exercises: Exercise[]; users: User[]; onFeedback: (id: string, feedback: string, score?: number) => void }) { const [feedbacks, setFeedbacks] = useState<Record<string, string>>({}); const [scores, setScores] = useState<Record<string, string>>({}); return <><PageHeading title="Submissions" subtitle="Review student work, scores, and feedback."/><div className="panel overflow-hidden p-0"><div className="overflow-x-auto"><table className="data-table"><thead><tr><th>Student</th><th>Exercise</th><th>Type · Level</th><th>Score</th><th>Status</th><th>Submitted</th><th>Feedback</th></tr></thead><tbody>{submissions.map((s) => { const e = exercises.find((x) => x.id === s.exerciseId); const u = users.find((x) => x.id === s.student); return <tr key={s.id}><td><div className="flex items-center gap-2"><span className="mini-avatar">{u?.name.split(" ").map((x) => x[0]).join("")}</span><b>{u?.name ?? "Student"}</b></div></td><td>{e?.title ?? "Removed exercise"}</td><td>{e?.type} · {e?.level}</td><td><b className="text-[#6567d8]">{s.graded ? `${s.score}/${s.max} (${Math.round(s.score / Math.max(s.max, 1) * 100)}%)` : "—"}</b>{!s.graded && <input aria-label="Points earned" type="number" min="0" max={s.max} className="feedback-input mt-1 block" value={scores[s.id] ?? "0"} onChange={(x) => setScores({ ...scores, [s.id]: x.target.value })}/>}</td><td><span className={s.graded ? "status-done" : "status-wait"}>{s.graded ? "Completed" : "Awaiting grading"}</span></td><td>{new Date(s.submitted).toLocaleString()}</td><td><div className="flex min-w-[190px] gap-1"><input className="feedback-input" value={feedbacks[s.id] ?? s.feedback} onChange={(x) => setFeedbacks({ ...feedbacks, [s.id]: x.target.value })} placeholder="Add feedback"/><button className="feedback-save" onClick={() => onFeedback(s.id, feedbacks[s.id] ?? s.feedback, s.graded ? undefined : Number(scores[s.id] ?? 0))} aria-label={s.graded ? "Save feedback" : "Grade and save feedback"}><Check size={14}/></button></div></td></tr>; })}</tbody></table></div>{!submissions.length && <Empty title="No submissions yet" description="Student submissions will appear here when exercises are completed."/>}</div></>; }
function PeoplePage({ users, role, onAdd, onModerate }: { users: User[]; role: Role; onAdd: () => void; onModerate: (target: User, action: "warn" | "ban" | "kick" | "promote", nextRole?: Role) => void }) {
  const canManage = role === "admin" || role === "owner";
  const shown = users.filter((u) => canManage || u.role === "student");
  return <><PageHeading title={canManage ? "People" : "My students"} subtitle={canManage ? "Workspace profiles and account roles." : "Students in your classes."} action={canManage ? <button onClick={onAdd} className="primary-btn"><Plus size={16}/>Add user</button> : null}/><div className="people-grid">{shown.map((u) => <article className="person-card" key={u.id}><div className="flex items-center gap-3"><div className="person-avatar">{u.name.split(" ").map((n) => n[0]).join("")}</div><div className="min-w-0"><h3 className="truncate text-sm font-bold">{u.name}</h3><p className="truncate text-xs text-[#969aab]">{u.email}</p></div></div><div className="mt-4 border-t border-[#f0f1f5] pt-3"><span className="rounded-full bg-[#f2f2ff] px-2.5 py-1 text-[10px] font-bold capitalize text-[#6466d8]">Role now: {u.role}</span></div>{canManage && u.role !== "owner" && <div className="mt-3 flex flex-wrap gap-2"><button className="secondary-btn" onClick={() => onModerate(u, "warn")}><TriangleAlert size={13}/>Warn</button><button className="secondary-btn" onClick={() => onModerate(u, "ban")}><Ban size={13}/>Ban</button><button className="secondary-btn" onClick={() => onModerate(u, "kick")}><UserX size={13}/>Kick</button><label className="flex items-center gap-1 text-[10px] font-semibold text-[#777c91]">Promote / role then<select aria-label={`Change role for ${u.name}`} className="filter-select rounded-md border border-[#e9ebf1] p-1" value={u.role} onChange={(event) => onModerate(u, "promote", event.target.value as Role)}><option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Admin</option></select></label></div>}</article>)}</div></>;
}

function ModerationPopup({ notice, onExit }: { notice: ModerationNotice; onExit: () => void }) {
  const title = notice.kind === "ban" ? "Account banned" : notice.kind === "kick" ? "Sign-out required" : "Administrator warning";
  return <div className="moderation-overlay"><section role="alertdialog" aria-modal="true" aria-labelledby="moderation-title" className="moderation-dialog"><button className="moderation-exit" onClick={onExit}>EXIT</button><TriangleAlert className="mb-3 text-amber-500" size={26}/><h2 id="moderation-title" className="text-xl font-bold">{title}</h2><p className="mt-3 text-sm leading-6 text-[#62677b]">{notice.message}</p><button className="primary-btn mt-5 w-full justify-center" onClick={onExit}>Exit</button></section></div>;
}
function ClassesPage({ users, exercises, submissions }: { users: User[]; exercises: Exercise[]; submissions: Submission[] }) {
  const [name, setName] = useState("");
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectedExercises, setSelectedExercises] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const students = users.filter((u) => u.role === "student" && u.active);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("englr-classes-v2");
      if (saved) {
        const parsed = JSON.parse(saved) as ClassGroup[];
        if (Array.isArray(parsed)) setClasses(parsed);
      }
    } catch { /* Keep the page usable if browser storage is unavailable. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) {
      try { window.localStorage.setItem("englr-classes-v2", JSON.stringify(classes)); }
      catch { /* Storage limits should not break class editing. */ }
    }
  }, [classes, loaded]);

  function createClass(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    setClasses((current) => [{ id: crypto.randomUUID(), name: cleanName, studentIds: selectedStudents, exerciseIds: selectedExercises, createdAt: new Date().toISOString() }, ...current]);
    setName("");
    setSelectedStudents([]); setSelectedExercises([]);
  }
  function beginEditing(group: ClassGroup) {
    setSelectedStudents(group.studentIds);
    setSelectedExercises(group.exerciseIds ?? []);
    setEditingId(group.id);
  }
  function saveStudents(id: string) {
    setClasses((current) => current.map((group) => group.id === id ? { ...group, studentIds: selectedStudents, exerciseIds: selectedExercises } : group));
    setEditingId(null);
  }
  function deleteClass(group: ClassGroup) {
    if (window.confirm(`Delete “${group.name}”? This removes the class and its student list.`)) {
      setClasses((current) => current.filter((item) => item.id !== group.id));
      if (editingId === group.id) setEditingId(null);
    }
  }

  return <>
    <PageHeading title="Classes" subtitle="Keep each learning group and its student list in one place." />
    <section className="panel class-create">
      <div><h2>Create a class</h2><p>Give the group a name, then add students.</p></div>
      <form onSubmit={createClass}>
        <input className="form-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={70} placeholder="For example, Tuesday English group" aria-label="New class name" />
        <button className="primary-btn" type="submit" disabled={!name.trim()}><Plus size={15} />Create class</button>
      </form>
    </section>
    {classes.length ? <div className="class-grid">{classes.map((group) => <article className="panel class-card" key={group.id}>
      <div className="class-card-heading"><span className="small-icon"><GraduationCap size={17} /></span><div className="min-w-0"><h2>{group.name}</h2><p>{group.studentIds.length} {group.studentIds.length === 1 ? "student" : "students"}</p></div></div>
      {editingId === group.id ? <div className="class-student-picker"><p>Select the students in this class. Students remain listed while offline.</p>{students.length ? students.map((student) => <label className="class-student-option" key={student.id}><input type="checkbox" checked={selectedStudents.includes(student.id)} onChange={(event) => setSelectedStudents((current) => event.target.checked ? [...current, student.id] : current.filter((id) => id !== student.id))} /><span>{student.name}</span><small>{student.email || "Student account"}</small></label>) : <p className="class-no-students">No student profiles were returned. Check the teacher profile access policy in Supabase; student online status does not affect this list.</p>}<div className="class-edit-actions"><button className="secondary-btn" onClick={() => setEditingId(null)}>Cancel</button><button className="primary-btn" onClick={() => saveStudents(group.id)}>Save students</button></div></div> : <>
        {group.studentIds.length > 0 && <div className="class-member-list">{group.studentIds.map((id) => users.find((u) => u.id === id)).filter((student): student is User => Boolean(student)).map((student) => <span className="class-member-chip" key={student.id}>{student.name}</span>)}</div>}
        <div className="class-card-actions"><button className="secondary-btn" onClick={() => beginEditing(group)}><Users size={14} />{group.studentIds.length ? "Edit students" : "Add students"}</button><button className="danger-btn" onClick={() => deleteClass(group)}><Trash2 size={14} />Delete</button></div>
      </>}
    </article>)}</div> : <div className="panel class-empty"><span className="small-icon"><GraduationCap size={18} /></span><h2>No classes yet</h2><p>Create a class above. It will stay here when you visit another page or reopen this browser.</p></div>}
  </>;
}
function ReportsPage({ submissions, exercises, users, role }: { submissions: Submission[]; exercises: Exercise[]; users: User[]; role: Role }) { const avg = submissions.length ? Math.round(submissions.reduce((a, s) => a + (s.graded ? s.score / Math.max(s.max, 1) * 100 : 0), 0) / submissions.length) : 0; const done = submissions.length; return <><PageHeading title="Reports & progress" subtitle="A clear view of learning activity recorded in this workspace."/><div className="metric-grid"><Metric label="Average score" value={done ? `${avg}%` : "—"} hint="graded submissions" icon={BarChart3} color="bg-[#efefff] text-[#6567d8]"/><Metric label="Completed work" value={done} hint={`${exercises.length} exercises available`} icon={CheckCircle2} color="bg-[#e8f8f2] text-[#32a982]"/><Metric label="Awaiting grading" value={submissions.filter((s) => !s.graded).length} hint="open responses" icon={Clock3} color="bg-[#fff3e8] text-[#e99a4b]"/></div><div className="panel mt-5"><div className="panel-heading"><div><h3>Score overview</h3><p>Results from submitted exercises</p></div></div>{submissions.length ? <div className="space-y-4">{submissions.map((s) => { const ex = exercises.find((e) => e.id === s.exerciseId); const percent = s.graded ? Math.round(s.score / Math.max(s.max, 1) * 100) : 0; const name = users.find((u) => u.id === s.student)?.name; return <div className="score-line" key={s.id}><div className="flex min-w-0 flex-1 items-center gap-3"><span className="small-icon">{ex?.type === "Listening" ? <Headphones size={16}/> : <BookOpen size={16}/>}</span><span className="min-w-0"><b className="block truncate">{ex?.title ?? "Exercise"}</b><small>{role === "student" ? ex?.type : name} · {new Date(s.submitted).toLocaleDateString()}</small></span></div><div className="score-bar"><span style={{ width: `${percent}%` }}/></div><b className="w-10 text-right text-xs">{s.graded ? `${percent}%` : "—"}</b></div>})}</div> : <Empty title="No learning data yet" description="Charts and averages will appear after exercises are submitted."/>}</div></>; }

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) { return <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><div role="dialog" aria-modal="true" aria-label={title} className="modal-card"><div className="modal-head"><div className="flex items-center gap-3"><Logo compact/><div><span className="eyebrow">ENGLR WORKSPACE</span><h2 className="mt-1 text-xl font-bold">{title}</h2></div></div><button className="icon-close" onClick={onClose} aria-label="Close"><X size={17}/></button></div>{children}</div></div>; }
function ExerciseForm({ onSubmit }: { onSubmit: (form: FormData) => void }) { return <form action={onSubmit} className="space-y-3"><div className="grid grid-cols-2 gap-3"><label className="form-label col-span-2">Exercise title<input required name="title" className="form-input" placeholder="e.g. A weekend in Brighton"/></label><label className="form-label">Category<select name="type" className="form-input"><option>Listening</option><option>Reading</option></select></label><label className="form-label">CEFR level<select name="level" className="form-input">{levels.map((l) => <option key={l}>{l}</option>)}</select></label></div><label className="form-label">Short instructions<input name="description" className="form-input" placeholder="What should students focus on?"/></label><label className="form-label">Passage<textarea required name="passage" className="form-input min-h-[130px]" placeholder="Write the complete passage. Listening activities use spoken audio generated from this text."/></label><div className="rounded-xl bg-[#f4f5ff] p-3 text-xs leading-5 text-[#686a9a]">Every activity needs 12 passage-based questions. Listening audio is spoken automatically from the passage, so no sound file is needed.</div><div className="space-y-3"><p className="eyebrow">12 QUESTIONS</p>{Array.from({ length: 12 }, (_, index) => <div key={index} className="rounded-xl border border-[#eceef4] p-3"><b className="mb-2 block text-xs text-[#666b80]">Question {index + 1}</b><label className="form-label">Prompt<input required name={`question${index + 1}`} className="form-input" placeholder="Ask about a fact in the passage"/></label><label className="form-label mt-2">Answer options <span className="font-normal text-[#a0a4b2]">(comma separated; leave blank for a typed answer)</span><input name={`options${index + 1}`} className="form-input" placeholder="Correct answer, Other choice, Another choice"/></label><label className="form-label mt-2">Correct answer<input required name={`answer${index + 1}`} className="form-input" placeholder="Exact answer"/></label></div>)}</div><label className="form-label">Deadline (optional)<input name="due" type="date" className="form-input"/></label><label className="flex items-center gap-2 py-1 text-xs font-semibold text-[#63687d]"><input name="publish" type="checkbox" defaultChecked className="accent-[#6567d8]"/> Publish now</label><div className="flex justify-end gap-2 border-t border-[#eff0f5] pt-4"><button type="reset" className="secondary-btn">Reset</button><button className="primary-btn"><Check size={15}/>Save exercise</button></div></form>; }
function UserForm({ onSubmit }: { onSubmit: (form: FormData) => void }) { return <form action={onSubmit} className="space-y-3"><label className="form-label">Full name<input required name="name" className="form-input" placeholder="Taylor Morgan"/></label><label className="form-label">Email<input required name="email" type="email" className="form-input" placeholder="taylor@example.com"/></label><label className="form-label">Account role<select name="role" className="form-input"><option>student</option><option>teacher</option></select></label><div className="rounded-xl bg-[#fff8ed] p-3 text-xs leading-5 text-[#8f7048]">ENGLR sends an email invitation. The new account owner sets their own password from that link.</div><div className="flex justify-end border-t border-[#eff0f5] pt-4"><button className="primary-btn"><Plus size={15}/>Send invitation</button></div></form>; }
function Empty({ title, description }: { title: string; description: string }) { return <div className="empty-state"><span className="empty-icon"><CircleHelp size={18}/></span><b>{title}</b><span>{description}</span></div>; }
