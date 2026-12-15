import {
  ANY,
  findCategory,
  withCategory,
  type FilterOption,
  type TypeFilter,
} from "@/lib/property-category";
import { cn } from "@/lib/utils";

import { OptionList } from "./OptionList";
import { choiceClass, OVERLINE } from "./styles";

/** Said in place of the list by a choice with no types of its own. */
const NOTES: Record<string, string> = {
  [ANY]: "Showing all property types. Pick a category to narrow it down.",
  apartment: "Shows all apartments. Use Bedrooms to narrow it down.",
  land: "Shows all land.",
};

/** A category, then a type in it. Choices apply as they are made. */
export function PropertyTypePanel<T extends TypeFilter>({
  filters,
  categories,
  onChange,
}: {
  filters: T;
  categories: readonly FilterOption[];
  onChange: (next: T) => void;
}) {
  const current = filters.type ?? ANY;
  const category = findCategory(filters.type);

  return (
    <div className="flex flex-col gap-3">
      <p className={OVERLINE}>Category</p>
      <div
        role="group"
        aria-label="Category"
        className={cn(
          "gap-1.5",
          /* Five don't fit across a phone; threes leave none on its own. */
          categories.length > 4 ? "grid grid-cols-3 sm:flex" : "flex flex-wrap",
        )}
      >
        {categories.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={current === value}
            onClick={() => onChange(withCategory(filters, value === ANY ? undefined : value))}
            className={cn(choiceClass(current === value), "flex-auto px-2.5")}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="border-ink-100 border-t" />
      {category?.types.length ? (
        <OptionList
          label={`${category.label} types`}
          options={[{ value: ANY, label: "Any" }, ...category.types]}
          value={filters.subtype ?? ANY}
          onPick={(subtype) =>
            onChange({ ...filters, subtype: subtype === ANY ? undefined : subtype })
          }
        />
      ) : (
        <p className="text-ink-500 text-[13px] leading-5">{NOTES[current]}</p>
      )}
    </div>
  );
}
