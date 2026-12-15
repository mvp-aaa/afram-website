"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { track } from "@/lib/analytics/track";

/**
 * Sends `virtual_page_view` for every page, the first load included. Next
 * moves between pages without reloading, so the page view GTM sees on load is
 * the only one it would ever see. Query-string changes (filters on
 * /properties) aren't new pages and send nothing. See the README for the GTM
 * side: the GA4 tag must not send its own page view on load.
 */
export function PageViewTracking() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);

  useEffect(() => {
    // Strict Mode runs effects twice in development: one page, one event.
    if (last.current === pathname) return;
    last.current = pathname;
    track("virtual_page_view", { page_path: pathname, page_location: window.location.href });
  }, [pathname]);

  return null;
}
