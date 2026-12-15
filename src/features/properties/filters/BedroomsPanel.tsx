import { ANY, BEDROOM_OPTIONS } from "@/lib/property-category";

import { choiceClass } from "./styles";

/** Any, Studio, 1, 2, 3 or 4+. */
export function BedroomsPanel({
  value = ANY,
  onPick,
}: {
  value?: string;
  onPick: (value?: string) => void;
}) {
  return (
    <div role="group" aria-label="Bedrooms" className="grid grid-cols-3 gap-1.5">
      {BEDROOM_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value === ANY ? undefined : option.value)}
          className={choiceClass(option.value === value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
