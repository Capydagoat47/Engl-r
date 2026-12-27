import Image from "next/image";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Image
        src="/englr-logo.png"
        width={1280}
        height={1280}
        alt={compact ? "ENGLR logo" : ""}
        className={`${compact ? "h-9 w-9" : "h-11 w-11"} shrink-0 rounded-xl object-cover`}
      />
      {!compact && (
        <span className="text-xl font-bold tracking-tight text-[#20243a]">
          ENGLR
        </span>
      )}
    </div>
  );
}
