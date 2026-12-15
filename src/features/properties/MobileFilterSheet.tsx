"use client";

import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button-variants";
import { BedroomsPanel } from "@/features/properties/filters/BedroomsPanel";
import { ANY_LOCATION, type FilterFieldsProps } from "@/features/properties/filters/FilterFields";
import {
  priceLabel,
  priceOptions,
  priceValue,
  SORT_OPTIONS,
  STATUS_OPTIONS,
  withPrice,
  withSort,
  withStatus,
} from "@/features/properties/filters/options";
import { PropertyTypePanel } from "@/features/properties/filters/PropertyTypePanel";
import { choiceClass } from "@/features/properties/filters/styles";
import {
  ANY,
  bedroomsLabel,
  hasBedrooms,
  typeFieldLabel,
  type FilterOption,
} from "@/lib/property-category";
import { cn } from "@/lib/utils";

/** One row: a filter's name and current value, its choices revealed beneath
 *  when tapped. Only the caller decides which row (if any) is open, so opening
 *  one closes the others: a visitor sees one clear decision at a time. */
function FilterRow({
  label,
  value,
  onPress,
  isOpen,
  children,
}: {
  label: string;
  value: string;
  onPress: () => void;
  /** Left out for a row that goes somewhere else. */
  isOpen?: boolean;
  children?: ReactNode;
}) {
  const Chevron = isOpen === undefined ? ChevronRight : ChevronDown;
  return (
    <div className="border-ink-100 border-b last:border-b-0">
      <button
        type="button"
        onClick={onPress}
        aria-expanded={isOpen}
        className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left"
      >
        <span className="text-ink-900 shrink-0 text-[15px] font-medium">{label}</span>
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="text-ink-500 truncate text-[14px]">{value}</span>
          <Chevron
            className={cn(
              "text-ink-300 h-4 w-4 shrink-0 transition-transform",
              isOpen && "rotate-180",
            )}
            aria-hidden
          />
        </span>
      </button>
      {isOpen && <div className="pb-5">{children}</div>}
    </div>
  );
}

/** A filter's choices as a two-column grid of buttons. */
function ChoiceGrid({
  options,
  value,
  onPick,
}: {
  options: readonly FilterOption[];
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value)}
          className={cn(choiceClass(option.value === value), "min-h-11")}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export interface MobileFilterSheetProps extends Omit<FilterFieldsProps, "compact"> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "12 properties". Left out while listings are paused, and Status and Sort
   *  with it: both only act on the results. */
  resultLabel?: string;
  /** Left out when nothing is filtered. */
  onClear?: () => void;
}

type RowName = "type" | "bedrooms" | "price" | "status" | "sort";

/**
 * The mobile equivalent of the desktop filter card — everything the same
 * filters do, laid out the way iOS Settings groups options: a sheet you
 * pull up on demand (not chrome permanently competing with the map for
 * screen space), one row per filter showing its current value collapsed,
 * and tapping a row is the only way its options appear at all. Nothing
 * about afram-web informs this shape — no comparable filter panel exists
 * there to port — this is a fresh application of a well-known pattern
 * (progressive disclosure), not a copy of anything specific.
 *
 * Built on the native <dialog> element, the same convention as
 * LocationPicker and VerifyTitleDialog elsewhere in this codebase — see
 * LocationPicker's own comment for why the `open ? "flex" : "hidden"`
 * class below is load-bearing, not decoration: an unconditional `flex`
 * here would keep the sheet visible even while "closed", since Tailwind's
 * generated CSS (author-origin) always beats the browser's own
 * `dialog:not([open]) { display: none }` (user-agent origin).
 */
export function MobileFilterSheet({
  open,
  onOpenChange,
  filters,
  onChange,
  location,
  onLocationClick,
  categories,
  currency,
  resultLabel,
  onClear,
}: MobileFilterSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [openRow, setOpenRow] = useState<RowName | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const row = (name: RowName) => ({
    isOpen: openRow === name,
    onPress: () => setOpenRow((current) => (current === name ? null : name)),
  });

  const price = priceValue(filters);
  const labelOf = (options: readonly FilterOption[], value: string) =>
    options.find((option) => option.value === value)?.label ?? "";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="mobile-filter-sheet-title"
      onClose={() => {
        onOpenChange(false);
        setOpenRow(null);
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
      className={cn(
        open ? "flex" : "hidden",
        "m-0 max-h-[85vh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl border-0 bg-white p-0 shadow-xl backdrop:bg-black/50",
        "fixed inset-x-0 top-auto bottom-0",
      )}
    >
      <div className="border-ink-100 flex shrink-0 items-center justify-between border-b px-5 py-4">
        <h2 id="mobile-filter-sheet-title" className="text-ink-900 text-[16px] font-semibold">
          Filters
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialogRef.current?.close()}
          className="text-ink-500 hover:bg-ink-50 flex h-10 w-10 items-center justify-center rounded-full border-none bg-transparent"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5">
        <FilterRow
          label="Location"
          value={location ?? ANY_LOCATION}
          onPress={() => {
            dialogRef.current?.close();
            onLocationClick();
          }}
        />
        <FilterRow label="Property type" value={typeFieldLabel(filters)} {...row("type")}>
          <PropertyTypePanel filters={filters} categories={categories} onChange={onChange} />
        </FilterRow>
        {hasBedrooms(filters.type) && (
          <FilterRow label="Bedrooms" value={bedroomsLabel(filters.bedrooms)} {...row("bedrooms")}>
            <BedroomsPanel
              value={filters.bedrooms}
              onPick={(bedrooms) => onChange({ ...filters, bedrooms })}
            />
          </FilterRow>
        )}
        <FilterRow label="Price" value={priceLabel(price, currency)} {...row("price")}>
          <ChoiceGrid
            options={priceOptions(currency)}
            value={price}
            onPick={(value) => onChange(withPrice(filters, value))}
          />
        </FilterRow>
        {resultLabel && (
          <>
            <FilterRow
              label="Status"
              value={labelOf(STATUS_OPTIONS, filters.status ?? ANY)}
              {...row("status")}
            >
              <ChoiceGrid
                options={STATUS_OPTIONS}
                value={filters.status ?? ANY}
                onPick={(value) => onChange(withStatus(filters, value))}
              />
            </FilterRow>
            <FilterRow
              label="Sort"
              value={labelOf(SORT_OPTIONS, filters.sort ?? ANY)}
              {...row("sort")}
            >
              <ChoiceGrid
                options={SORT_OPTIONS}
                value={filters.sort ?? ANY}
                onPick={(value) => onChange(withSort(filters, value))}
              />
            </FilterRow>
          </>
        )}
      </div>

      <div className="border-ink-100 flex shrink-0 items-center justify-between gap-3 border-t px-5 py-4">
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="text-brand-600 min-h-10 text-[14px] font-semibold"
          >
            Clear all
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className={buttonVariants("primary", "md")}
        >
          {resultLabel ? `Show ${resultLabel}` : "Done"}
        </button>
      </div>
    </dialog>
  );
}
