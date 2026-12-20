import { cn } from "@/lib/utils";

export function BrandLogo({
  className,
  showWordmark = true,
  compact = false,
}: {
  className?: string;
  showWordmark?: boolean;
  compact?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-white shadow-sm",
          compact ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        <svg
          width={compact ? 18 : 20}
          height={compact ? 18 : 20}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 13.5H7.2L9.8 6.5L13.6 17.5L16.4 10.5L18.2 13.5H21"
            stroke="currentColor"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showWordmark && (
        <div className="flex items-center gap-1.5">
          <span className={cn("font-bold tracking-tight text-foreground", compact ? "text-base" : "text-lg")}>
            Pulse<span className="text-primary">IQ</span>
          </span>
        </div>
      )}
    </div>
  );
}
