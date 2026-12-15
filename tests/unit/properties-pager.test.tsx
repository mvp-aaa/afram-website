import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Property } from "@/features/landing/data/properties";
import { PropertiesBrowser } from "@/features/properties/PropertiesBrowser";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/properties",
  useSearchParams: () => new URLSearchParams(),
}));

// The map view isn't under test, and MapLibre's CSS doesn't load in jsdom.
vi.mock("@/features/properties/map/PropertyMap", () => ({ PropertyMap: () => null }));

/* V2's stepper under the listings: nine a page, numbered pages between
   previous/next arrows, hidden when everything fits on one page. */

const property = (n: number): Property => ({
  id: `p${n}`,
  slug: `listing-${n}`,
  name: `Listing ${n}`,
  location: "Cantonments, Accra",
  city: "Cantonments",
  region: "Greater Accra",
  coordinates: { lat: 5.6, lng: -0.18 },
  boundary: null,
  tags: [],
  price: 100_000 + n,
  currency: "USD",
  beds: 2,
  baths: 1,
  sqft: 1200,
  image: "https://example.com/img.jpg",
  status: "listed",
  type: "Apartment",
  images: ["https://example.com/img.jpg"],
  about: "",
  amenities: [],
  legal: {
    titleType: "Indenture",
    landCertificate: "On file",
    listingStatus: "Live on Afram Marketplace",
    verification: "Afram-verified listing",
  },
  address: { street: "", gps: "", propertyId: `p${n}` },
  developer: "Afram Marketplace",
  priceHistory: [],
  isFeatured: false,
  updatedAt: null,
});

const listings = (count: number) => Array.from({ length: count }, (_, i) => property(i + 1));
const shownNames = () =>
  screen.queryAllByRole("heading", { name: /^Listing \d+$/ }).map((h) => h.textContent);

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

describe("properties pager", () => {
  it("shows nine listings a page and steps through the rest", () => {
    render(<PropertiesBrowser properties={listings(12)} />);
    const pager = screen.getByRole("navigation", { name: "Pagination" });

    expect(shownNames()).toHaveLength(9);
    expect(within(pager).getByRole("button", { name: "1" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(pager).getByRole("button", { name: "Previous page" })).toBeDisabled();

    fireEvent.click(within(pager).getByRole("button", { name: "Next page" }));
    expect(shownNames()).toHaveLength(3);
    expect(within(pager).getByRole("button", { name: "2" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(pager).getByRole("button", { name: "Next page" })).toBeDisabled();

    fireEvent.click(within(pager).getByRole("button", { name: "1" }));
    expect(shownNames()).toHaveLength(9);
  });

  it("is hidden when everything fits on one page", () => {
    render(<PropertiesBrowser properties={listings(9)} />);
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
  });
});

describe("listings paused", () => {
  it("keeps the filters and search but shows no properties", () => {
    render(<PropertiesBrowser properties={listings(12)} showListings={false} />);

    expect(screen.getByRole("searchbox")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Property type:/ })).toBeInTheDocument();
    expect(screen.queryByText(/propert(y|ies) found/)).not.toBeInTheDocument();
    expect(shownNames()).toHaveLength(0);
    expect(screen.queryByRole("navigation", { name: "Pagination" })).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ propert(y|ies)/)).not.toBeInTheDocument();
  });
});
