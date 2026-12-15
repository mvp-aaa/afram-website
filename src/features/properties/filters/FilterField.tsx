import { ChevronDown, type LucideIcon } from "lucide-react";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { FIELD, FIELD_OPEN, PANEL } from "./styles";
import { useDismiss } from "./useDismiss";

interface FieldProps {
  label: string;
  icon: LucideIcon;
  /** The current selection, as shown. */
  value: string;
  /** Something is chosen, so the value stands out from an untouched field. */
  chosen: boolean;
  /** 40px and unlabelled, where the filters have to stay out of the way. */
  compact?: boolean;
}

/** A filter's name over the button that opens it. The name is read out as part
 *  of the button: "Price: Any price". */
export function FieldButton({
  label,
  icon: Icon,
  value,
  chosen,
  compact = false,
  open = false,
  ...buttonProps
}: FieldProps & { open?: boolean } & Omit<ComponentProps<"button">, "value">) {
  return (
    <>
      {!compact && (
        <span aria-hidden className="text-ink-900 mb-1.5 block text-[13px] font-semibold">
          {label}
        </span>
      )}
      <button
        type="button"
        aria-label={`${label}: ${value}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        {...buttonProps}
        className={cn(FIELD, compact ? "h-10 gap-2 px-3" : "h-12", open && FIELD_OPEN)}
      >
        <Icon
          className={cn("h-4 w-4 shrink-0", chosen ? "text-brand-500" : "text-ink-400")}
          aria-hidden
        />
        <span className={cn("min-w-0 flex-1 truncate", !chosen && "text-ink-500")}>{value}</span>
        <ChevronDown
          className={cn("text-ink-400 h-4 w-4 shrink-0 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
    </>
  );
}

/** One filter: its name, its current value, and the panel that changes it. */
export function FilterField({
  panelClassName,
  children,
  ...field
}: FieldProps & {
  /** Where the panel sits under the field, and how wide it is. */
  panelClassName: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();
  const close = () => {
    setOpen(false);
    document.getElementById(buttonId)?.focus();
  };
  // A press elsewhere is on its way to something; only Escape brings focus back.
  useDismiss(boxRef, open, (reason) => (reason === "escape" ? close() : setOpen(false)));

  return (
    <div ref={boxRef} className="relative min-w-0">
      <FieldButton
        {...field}
        id={buttonId}
        open={open}
        onClick={() => setOpen((isOpen) => !isOpen)}
      />
      {open && (
        <div
          role="dialog"
          aria-label={field.label}
          className={cn(PANEL, "max-w-[calc(100vw-3rem)]", panelClassName)}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}
