import { Check } from "lucide-react";

import type { FilterOption } from "@/lib/property-category";
import { cn } from "@/lib/utils";

/** One choice to a line, the current one tinted and ticked. */
export function OptionList({
  label,
  options,
  value,
  onPick,
}: {
  label: string;
  options: readonly FilterOption[];
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <div role="listbox" aria-label={label} className="flex flex-col gap-0.5">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="option"
            aria-selected={selected}
            onClick={() => onPick(option.value)}
            className={cn(
              "focus-visible:ring-brand-200 flex min-h-10 w-full items-center justify-between gap-3 rounded-[10px] px-3 text-left text-[14px] transition-colors outline-none focus-visible:ring-4",
              selected
                ? "bg-brand-50 text-brand-700 font-semibold"
                : "text-ink-900 hover:bg-ink-50 font-medium",
            )}
          >
            {option.label}
            {selected && <Check className="h-4 w-4 shrink-0" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}
