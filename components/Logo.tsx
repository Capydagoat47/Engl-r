import { GraduationCap } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#5b5ce2] text-white shadow-lg shadow-indigo-200">
        <GraduationCap size={22} strokeWidth={2.4} />
      </div>
      {!compact && (
        <span className="text-xl font-bold tracking-tight text-[#20243a]">
          ENGLR
        </span>
      )}
    </div>
  );
}
