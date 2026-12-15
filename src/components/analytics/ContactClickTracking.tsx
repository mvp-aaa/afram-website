"use client";

import { useEffect } from "react";

import { contactMethod, track } from "@/lib/analytics/track";

/**
 * Sends `contact_click` for any phone, WhatsApp or email link on the site —
 * contact panels, footer, legal pages — without each one wiring it up.
 */
export function ContactClickTracking() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const method = contactMethod(link.href);
      if (method) track("contact_click", { method });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
