import { ChevronDown } from "lucide-react";
import { useRef, useState } from "react";

import type { FilterOption } from "@/lib/property-category";
import { cn } from "@/lib/utils";

import { OptionList } from "./OptionList";
import { PANEL } from "./styles";
import { useDismiss } from "./useDismiss";

/** "Sort Featured": a choice that sits in a line of text, without a field
 *  around it. */
export function QuietSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly FilterOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];
  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };
  useDismiss(boxRef, open, (reason) => (reason === "escape" ? close() : setOpen(false)));

  return (
    <div ref={boxRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${label}: ${selected.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className={cn(
          "text-ink-500 hover:bg-ink-50 focus-visible:ring-brand-200 flex h-10 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] whitespace-nowrap transition-colors outline-none focus-visible:ring-4",
          open && "bg-ink-50",
        )}
      >
        {label}
        <span className="text-ink-900 font-semibold">{selected.label}</span>
        <ChevronDown
          className={cn("text-ink-400 h-3.5 w-3.5 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div className={cn(PANEL, "right-0 w-[220px] p-2")}>
          <OptionList
            label={label}
            options={options}
            value={selected.value}
            onPick={(next) => {
              onChange(next);
              close();
            }}
          />
        </div>
      )}
    </div>
  );
}
