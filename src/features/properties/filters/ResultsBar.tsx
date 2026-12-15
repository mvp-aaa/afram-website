import { X } from "lucide-react";
import type { ReactNode } from "react";

import { ANY } from "@/lib/property-category";
import type { PropertySearchFilters } from "@/lib/property-search-filters";

import { SORT_OPTIONS, STATUS_OPTIONS, withSort, withStatus, type FilterChip } from "./options";
import { QuietSelect } from "./QuietSelect";

/** The line under the filters: how many were found and why, then the quieter
 *  choices and how to look at them. */
export function ResultsBar({
  resultLabel,
  chips,
  filters,
  onChange,
  onClear,
  trailing,
}: {
  /** "12 properties". Left out while listings are paused: only the chosen
   *  filters show. */
  resultLabel?: string;
  chips: readonly FilterChip[];
  filters: PropertySearchFilters;
  onChange: (next: PropertySearchFilters) => void;
  /** Left out when nothing is filtered. */
  onClear?: () => void;
  trailing?: ReactNode;
}) {
  const clear = onClear && (
    <button
      type="button"
      onClick={onClear}
      className="text-brand-600 hover:text-brand-700 min-h-8 px-1 text-[13px] font-semibold"
    >
      Clear filters
    </button>
  );

  return (
    <div className="flex flex-col gap-2">
      {resultLabel && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="flex items-center gap-3">
            <p className="text-ink-500 text-[14px]">
              <span className="text-ink-900 tnum font-semibold">{resultLabel}</span> found
            </p>
            {chips.length === 0 && clear}
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center sm:flex">
              <QuietSelect
                label="Status"
                options={STATUS_OPTIONS}
                value={filters.status ?? ANY}
                onChange={(value) => onChange(withStatus(filters, value))}
              />
              <QuietSelect
                label="Sort"
                options={SORT_OPTIONS}
                value={filters.sort ?? ANY}
                onChange={(value) => onChange(withSort(filters, value))}
              />
            </div>
            {trailing}
          </div>
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              aria-label={`Remove filter: ${chip.label}`}
              onClick={() => onChange(chip.without)}
              className="bg-brand-50 text-brand-700 hover:bg-brand-100 focus-visible:shadow-focus inline-flex h-8 max-w-full items-center gap-1.5 rounded-full pr-2.5 pl-3 text-[13px] font-semibold transition-colors outline-none"
            >
              <span className="truncate">{chip.label}</span>
              <X className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </button>
          ))}
          {clear}
        </div>
      )}
    </div>
  );
}
