"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  GraduationCap,
  BarChart3,
  Search,
  Menu,
} from "lucide-react";
import { Logo } from "./Logo";
import { useState } from "react";

const navByRole = {
  admin: [
    ["Overview", "/admin", LayoutDashboard],
    ["Users", "/admin/users", Users],
    ["Classes", "/admin/classes", GraduationCap],
    ["Exercises", "/admin/exercises", BookOpen],
    ["Reports", "/admin/reports", BarChart3],
  ],
  teacher: [
    ["Overview", "/teacher", LayoutDashboard],
    ["Students", "/teacher/students", Users],
    ["Exercises", "/teacher/exercises", BookOpen],
    ["Submissions", "/teacher/submissions", ClipboardCheck],
    ["Reports", "/teacher/reports", BarChart3],
  ],
  student: [
    ["Overview", "/student", LayoutDashboard],
    ["Listening", "/student/listening", BookOpen],
    ["Reading", "/student/reading", BookOpen],
    ["My progress", "/student/progress", BarChart3],
  ],
} as const;

export function DashboardShell({
  role,
  title,
  children,
}: {
  role: keyof typeof navByRole;
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const nav = navByRole[role];
  const name =
    role === "admin"
      ? "Olivia Martin"
      : role === "teacher"
        ? "Sarah Williams"
        : "Alex Morgan";

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-[#252940]">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[232px] flex-col border-r border-[#eceef5] bg-white transition-transform lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-[82px] items-center px-6">
          <Logo />
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4">
          {nav.map(([label, href, Icon]) => {
            const active =
              pathname === href ||
              (href !== `/${role}` && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${active ? "bg-[#efefff] text-[#5658d9]" : "text-[#74788f] hover:bg-[#f7f8fc] hover:text-[#252940]"}`}
              >
                <Icon size={19} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="m-4 rounded-2xl border border-[#eceef5] p-3">
          <div className="mb-3 flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dde1ff] text-xs font-bold text-[#5658d9]">
              {name
                .split(" ")
                .map((n) => n[0])
                .join("")}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{name}</p>
              <p className="text-xs capitalize text-[#9296a8]">{role}</p>
            </div>
          </div>
          <button
            onClick={() => router.push("/login")}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-[#85899b] hover:bg-[#f7f8fc]"
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>
      {open && (
        <button
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-slate-900/20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}
      <div className="lg:pl-[232px]">
        <header className="sticky top-0 z-20 flex h-[82px] items-center justify-between border-b border-[#eceef5] bg-white/95 px-5 backdrop-blur md:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 lg:hidden"
              onClick={() => setOpen(true)}
            >
              <Menu size={21} />
            </button>
            <h1 className="text-lg font-bold md:text-xl">{title}</h1>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            <div className="hidden items-center gap-2 rounded-xl bg-[#f7f8fc] px-3 py-2.5 text-[#9a9dac] md:flex">
              <Search size={16} />
              <span className="text-sm">Search</span>
              <kbd className="ml-8 rounded border bg-white px-1.5 py-0.5 text-[10px]">
                ⌘K
              </kbd>
            </div>
            <button
              onClick={() => router.push(`/${role}/notifications`)}
              className="relative rounded-xl border border-[#eceef5] p-2.5 text-[#777b90] hover:bg-[#f7f8fc]"
            >
              <Bell size={18} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-[#ff6b78]" />
            </button>
            <div className="hidden h-9 w-px bg-[#eceef5] sm:block" />
            <button className="hidden items-center gap-2 sm:flex">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-[#dde1ff] text-xs font-bold text-[#5658d9]">
                {name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </div>
              <ChevronDown size={15} />
            </button>
          </div>
        </header>
        <main className="p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
