import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PageViewTracking } from "@/components/analytics/PageViewTracking";

const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

describe("PageViewTracking", () => {
  beforeEach(() => {
    window.dataLayer = [];
    nav.pathname = "/";
  });
  afterEach(() => {
    delete window.dataLayer;
  });

  const paths = () => (window.dataLayer ?? []).map((e) => (e as { page_path: string }).page_path);

  it("sends a page view on the first load", () => {
    render(<PageViewTracking />);
    expect(window.dataLayer).toEqual([
      expect.objectContaining({ event: "virtual_page_view", page_path: "/" }),
    ]);
  });

  it("sends one per new page, none for a re-render of the same page", () => {
    const { rerender } = render(<PageViewTracking />);
    rerender(<PageViewTracking />);
    nav.pathname = "/properties";
    rerender(<PageViewTracking />);
    expect(paths()).toEqual(["/", "/properties"]);
  });
});
