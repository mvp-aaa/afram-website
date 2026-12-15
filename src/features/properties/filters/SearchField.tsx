import { Search } from "lucide-react";
import { useRef } from "react";

import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

import { FIELD } from "./styles";

/**
 * Free-text search over name, place and type. It filters as you type; the
 * button, or Enter, puts the keyboard away and goes to what was found.
 *
 * 16px text below `sm`: iOS zooms the page into any focused input smaller
 * than that.
 */
export function SearchField({
  value,
  onChange,
  onSubmit,
  compact = false,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  compact?: boolean;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <form
      role="search"
      className={cn("flex min-w-0 items-center gap-3", className)}
      onSubmit={(event) => {
        event.preventDefault();
        inputRef.current?.blur();
        onSubmit();
      }}
    >
      <div className="relative min-w-0 flex-1">
        <Search
          className="text-ink-400 pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
          aria-hidden
        />
        <input
          ref={inputRef}
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={compact ? "Search properties" : "Search units, projects, etc."}
          aria-label="Search properties"
          enterKeyHint="search"
          className={cn(
            FIELD,
            "placeholder:text-ink-400 pl-10 placeholder:font-normal focus:bg-white max-sm:text-base",
            compact ? "h-10" : "h-12",
          )}
        />
      </div>
      {!compact && (
        <button
          type="submit"
          className={buttonVariants("primary", "lg", "hidden px-8 sm:inline-flex")}
        >
          Search
        </button>
      )}
    </form>
  );
}
