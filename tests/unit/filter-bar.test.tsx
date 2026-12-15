import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Property } from "@/features/landing/data/properties";
import { FilterBar } from "@/features/properties/filters/FilterBar";
import {
  categoryOptions,
  listingCurrency,
  priceLabel,
  priceValue,
  withPrice,
} from "@/features/properties/filters/options";
import type { PropertySearchFilters } from "@/lib/property-search-filters";

const onChange = vi.fn();
const onClear = vi.fn();
const onLocationClick = vi.fn();

const listing = (type: string, currency = "GHS") => ({ type, currency }) as Property;

/** The bar with real state behind it, so a choice shows as it would on the page. */
function Harness({
  start = {},
  search = "",
  paused = false,
}: {
  start?: PropertySearchFilters;
  search?: string;
  paused?: boolean;
}) {
  const [filters, setFilters] = useState(start);
  return (
    <FilterBar
      filters={filters}
      onChange={(next) => {
        onChange(next);
        setFilters(next);
      }}
      location={filters.region ? "Ashanti" : null}
      onLocationClick={onLocationClick}
      categories={categoryOptions([])}
      currency="GHS"
      search={search}
      onSearchChange={vi.fn()}
      resultCount={paused ? undefined : 3}
      onClear={onClear}
    />
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const missing = (name: string | RegExp) => screen.queryByRole("button", { name });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("FilterBar — fields", () => {
  it("names each field and shows its current value", () => {
    render(<Harness />);
    expect(button("Location: Anywhere")).toBeInTheDocument();
    expect(button("Property type: Any property type")).toBeInTheDocument();
    expect(button("Price: Any price")).toBeInTheDocument();
    expect(button("Sort: Featured")).toBeInTheDocument();
  });

  it("brings up Bedrooms for Apartment and House only", () => {
    render(<Harness />);
    expect(missing(/^Bedrooms:/)).toBeNull();
    fireEvent.click(button(/^Property type:/));
    for (const [category, shown] of [
      ["Apartment", true],
      ["Commercial", false],
      ["House", true],
      ["All", false],
    ] as const) {
      fireEvent.click(button(category));
      expect(Boolean(missing(/^Bedrooms:/)), category).toBe(shown);
    }
  });

  it("picks a type, then bedrooms, and drops both with the category", () => {
    render(<Harness start={{ type: "house" }} />);
    fireEvent.click(button("Property type: Any house"));
    fireEvent.click(screen.getByRole("option", { name: "Villa" }));
    fireEvent.click(button("Done"));
    expect(button("Property type: Villa")).toHaveFocus();

    fireEvent.click(button("Bedrooms: Any"));
    fireEvent.click(button("4+"));
    expect(onChange).toHaveBeenLastCalledWith({ type: "house", subtype: "villa", bedrooms: "4" });

    fireEvent.click(button("Property type: Villa"));
    fireEvent.click(button("Clear"));
    expect(onChange.mock.lastCall?.[0].type).toBeUndefined();
    expect(onChange.mock.lastCall?.[0].bedrooms).toBeUndefined();
  });

  it("picks a price band in the listings' currency", () => {
    render(<Harness />);
    fireEvent.click(button(/^Price:/));
    fireEvent.click(screen.getByRole("option", { name: /100,000.*300,000/ }));
    expect(onChange).toHaveBeenCalledWith({ priceMin: 100_000, priceMax: 300_000 });
  });

  it("closes a panel on Escape", () => {
    render(<Harness />);
    fireEvent.click(button(/^Price:/));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("option")).toBeNull();
    expect(button(/^Price:/)).toHaveFocus();
  });

  it("goes to the results on Search", () => {
    render(<Harness search="Roman" />);
    expect(screen.getAllByRole("searchbox")).toHaveLength(1);
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView; // jsdom has none
    fireEvent.click(button("Search"));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });
});

describe("FilterBar — what is filtering the list", () => {
  it("gives each filter a chip that takes it off", () => {
    render(<Harness start={{ region: "ashanti", type: "house", bedrooms: "3" }} />);
    fireEvent.click(button("Remove filter: 3 bedrooms"));
    expect(missing(/^Remove filter: 3 bedrooms/)).toBeNull();
    fireEvent.click(button("Remove filter: House · Any"));
    fireEvent.click(button("Remove filter: Ashanti"));
    expect(button("Location: Anywhere")).toBeInTheDocument();
    expect(missing("Clear filters")).toBeNull();
  });

  it("offers to clear a search too", () => {
    render(<Harness search="Roman" />);
    fireEvent.click(button("Clear filters"));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

describe("FilterBar — listings paused", () => {
  it("shows what is chosen but nothing about results", () => {
    render(<Harness paused start={{ type: "house" }} />);
    expect(screen.queryByText(/found$/)).toBeNull();
    expect(missing(/^Status:/)).toBeNull();
    expect(missing(/^Sort:/)).toBeNull();

    fireEvent.click(button(/^Filters/));
    const sheet = within(screen.getByRole("dialog", { name: "Filters" }));
    expect(sheet.queryByRole("button", { name: /^Sort/ })).toBeNull();
    expect(sheet.getByRole("button", { name: "Done" })).toBeInTheDocument();

    fireEvent.click(button("Remove filter: House · Any"));
    expect(onChange).toHaveBeenCalledWith({});
  });
});

describe("MobileFilterSheet", () => {
  const openSheet = () => {
    fireEvent.click(button(/^Filters/));
    return within(screen.getByRole("dialog", { name: "Filters" }));
  };

  it("opens one filter at a time, with Bedrooms for homes only", () => {
    render(<Harness />);
    const sheet = openSheet();
    expect(sheet.queryByRole("button", { name: /^Bedrooms/ })).toBeNull();
    fireEvent.click(sheet.getByRole("button", { name: /^Property type/ }));
    fireEvent.click(sheet.getByRole("button", { name: "Apartment" }));
    fireEvent.click(sheet.getByRole("button", { name: /^Bedrooms/ }));
    expect(sheet.queryByRole("button", { name: "Apartment" })).toBeNull();
    fireEvent.click(sheet.getByRole("button", { name: "Studio" }));
    expect(onChange).toHaveBeenLastCalledWith({ type: "apartment", bedrooms: "studio" });
    expect(sheet.getByRole("button", { name: "Show 3 properties" })).toBeInTheDocument();
  });
});

describe("options", () => {
  it("offers Land only while a listing is land", () => {
    const labels = (types: string[]) =>
      categoryOptions(types.map((type) => listing(type))).map((o) => o.label);
    expect(labels(["Villa"])).toEqual(["All", "Apartment", "House", "Commercial"]);
    expect(labels(["Villa", "bare_land"])).toContain("Land");
  });

  it("takes the currency most listings are priced in", () => {
    expect(listingCurrency([listing("a", "USD"), listing("b"), listing("c")])).toBe("GHS");
    expect(listingCurrency([])).toBe("GHS");
  });

  it("names any price range a link carries, not just the bands", () => {
    const value = priceValue({ priceMin: 250_000, priceMax: 750_000 });
    expect(priceLabel(value, "GHS")).toMatch(/250,000.*750,000/);
    expect(priceLabel(priceValue({ priceMin: 600_000 }), "GHS")).toMatch(/^Over .*600,000/);
    expect(priceLabel(priceValue({}), "GHS")).toBe("Any price");
    expect(withPrice({ priceMin: 1, priceMax: 2, sort: "price_asc" }, "any")).toEqual({
      sort: "price_asc",
    });
  });
});
