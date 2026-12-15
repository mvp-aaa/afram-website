import { BedDouble, House, MapPin, TrendingUp } from "lucide-react";

import { buttonVariants } from "@/components/ui/button-variants";
import {
  ANY,
  bedroomsLabel,
  hasBedrooms,
  typeFieldLabel,
  withCategory,
  type FilterOption,
} from "@/lib/property-category";
import type { PropertySearchFilters } from "@/lib/property-search-filters";
import { cn } from "@/lib/utils";

import { BedroomsPanel } from "./BedroomsPanel";
import { FieldButton, FilterField } from "./FilterField";
import { OptionList } from "./OptionList";
import { priceLabel, priceOptions, priceValue, withPrice } from "./options";
import { PropertyTypePanel } from "./PropertyTypePanel";
import { OVERLINE } from "./styles";

/** Shown in the Location field until a place is picked. */
export const ANY_LOCATION = "Anywhere";

export interface FilterFieldsProps {
  filters: PropertySearchFilters;
  onChange: (next: PropertySearchFilters) => void;
  /** The chosen place, or null. Location opens the page's own picker. */
  location: string | null;
  onLocationClick: () => void;
  categories: readonly FilterOption[];
  /** What the price bands are in. */
  currency: string;
  compact?: boolean;
}

/**
 * Location, Property type, Bedrooms and Price. Bedrooms comes up for an
 * apartment or a house only; without it the others share the row.
 */
export function FilterFields({
  filters,
  onChange,
  location,
  onLocationClick,
  categories,
  currency,
  compact = false,
}: FilterFieldsProps) {
  const withRooms = hasBedrooms(filters.type);
  const price = priceValue(filters);

  return (
    <div
      className={cn(
        "grid",
        compact ? "gap-2" : "gap-3 lg:gap-4",
        withRooms
          ? cn("grid-cols-2", compact ? "md:grid-cols-4" : "lg:grid-cols-4")
          : "grid-cols-3",
      )}
    >
      <div className="min-w-0">
        <FieldButton
          label="Location"
          icon={MapPin}
          value={location ?? ANY_LOCATION}
          chosen={Boolean(location)}
          compact={compact}
          onClick={onLocationClick}
        />
      </div>

      <FilterField
        label="Property type"
        icon={House}
        value={typeFieldLabel(filters)}
        chosen={Boolean(filters.type)}
        compact={compact}
        panelClassName={cn(
          "left-0 p-4",
          categories.length > 4 ? "w-[440px]" : "w-[392px]",
          /* Two to a row, this one is on the right: open towards the middle. */
          withRooms &&
            (compact ? "max-md:right-0 max-md:left-auto" : "max-lg:right-0 max-lg:left-auto"),
        )}
      >
        {(close) => (
          <>
            <PropertyTypePanel filters={filters} categories={categories} onChange={onChange} />
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onChange(withCategory(filters))}
                className={buttonVariants("ghost", "sm")}
              >
                Clear
              </button>
              <button type="button" onClick={close} className={buttonVariants("primary", "sm")}>
                Done
              </button>
            </div>
          </>
        )}
      </FilterField>

      {withRooms && (
        <FilterField
          label="Bedrooms"
          icon={BedDouble}
          value={bedroomsLabel(filters.bedrooms)}
          chosen={Boolean(filters.bedrooms)}
          compact={compact}
          panelClassName="left-0 w-[300px] p-4"
        >
          {(close) => (
            <div className="flex flex-col gap-3">
              <p className={OVERLINE}>Bedrooms</p>
              <BedroomsPanel
                value={filters.bedrooms}
                onPick={(bedrooms) => {
                  onChange({ ...filters, bedrooms });
                  close();
                }}
              />
            </div>
          )}
        </FilterField>
      )}

      <FilterField
        label="Price"
        icon={TrendingUp}
        value={priceLabel(price, currency)}
        chosen={price !== ANY}
        compact={compact}
        panelClassName="right-0 w-[280px] p-2"
      >
        {(close) => (
          <OptionList
            label="Price"
            options={priceOptions(currency)}
            value={price}
            onPick={(value) => {
              onChange(withPrice(filters, value));
              close();
            }}
          />
        )}
      </FilterField>
    </div>
  );
}
