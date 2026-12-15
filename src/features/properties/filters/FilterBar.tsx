import { SlidersHorizontal } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button-variants";
import { MobileFilterSheet } from "@/features/properties/MobileFilterSheet";
import { cn } from "@/lib/utils";

import { FilterFields, type FilterFieldsProps } from "./FilterFields";
import { filterChips } from "./options";
import { ResultsBar } from "./ResultsBar";
import { SearchField } from "./SearchField";

interface FilterBarProps extends FilterFieldsProps {
  search: string;
  onSearchChange: (value: string) => void;
  /** Left out while listings are paused: the chosen filters still show, but
   *  nothing that speaks of results. */
  resultCount?: number;
  onClear: () => void;
  /** The Grid/Map toggle. */
  trailing?: ReactNode;
}

/**
 * The browse filters, on both routes: a search box over Location, Property
 * type, Bedrooms and Price, then a line with the count, what is filtering it,
 * and the sort. `compact` is the slimmer card above the map.
 *
 * Below `sm` the fields collapse to one "Filters" button, which opens
 * MobileFilterSheet. Search stays on the page at every width, so a phone
 * returns the same results as a desktop (DEF: AFX-LST-058).
 */
export function FilterBar({
  search,
  onSearchChange,
  resultCount,
  onClear,
  trailing,
  ...fields
}: FilterBarProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { filters, onChange, location, currency, compact = false } = fields;
  /* Search has already been applied as it was typed. The button goes to what it
     found, clear of the site's sticky header. */
  const resultsRef = useRef<HTMLDivElement>(null);
  const showResults = () =>
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const chips = filterChips(filters, location, currency);
  const clear = chips.length > 0 || search.trim() ? onClear : undefined;
  const resultLabel =
    resultCount === undefined
      ? undefined
      : `${resultCount} ${resultCount === 1 ? "property" : "properties"}`;

  return (
    <div className={cn("flex flex-col", compact ? "gap-3" : "gap-4")}>
      <div
        className={cn(
          "border-ink-100 shadow-card relative z-30 flex min-w-0 gap-2 rounded-[20px] border bg-white",
          compact ? "p-2.5 sm:max-lg:flex-col" : "flex-col p-3 sm:gap-5 sm:p-5",
        )}
      >
        <SearchField
          value={search}
          onChange={onSearchChange}
          onSubmit={showResults}
          compact={compact}
          className={compact ? "flex-1 lg:max-w-[200px] xl:max-w-[280px]" : undefined}
        />
        <div className={cn("hidden min-w-0 sm:block", compact && "lg:flex-[3]")}>
          <FilterFields {...fields} />
        </div>
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className={buttonVariants(
            "secondary",
            "md",
            cn("shrink-0 sm:hidden", compact && "h-10 px-4"),
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Filters
          {chips.length > 0 && (
            <span className="bg-brand-500 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] text-white tabular-nums">
              {chips.length}
            </span>
          )}
        </button>
      </div>

      {/* Over the map and the cards, so its menus aren't cut off by them. */}
      <div ref={resultsRef} className="relative z-20 scroll-mt-[88px]">
        <ResultsBar
          resultLabel={resultLabel}
          chips={chips}
          filters={filters}
          onChange={onChange}
          onClear={clear}
          trailing={trailing}
        />
      </div>

      <MobileFilterSheet
        {...fields}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        resultLabel={resultLabel}
        onClear={clear}
      />
    </div>
  );
}
