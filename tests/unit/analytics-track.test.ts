import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";

import { ANALYTICS_EVENT_NAMES } from "@/lib/analytics/events";
import { contactMethod, track } from "@/lib/analytics/track";

describe("track", () => {
  afterEach(() => {
    delete window.dataLayer;
  });

  it("does nothing, and creates no dataLayer, without GTM", () => {
    track("verify_title_open");
    expect(window.dataLayer).toBeUndefined();
  });

  it("pushes the event and its fields when GTM is on the page", () => {
    window.dataLayer = [];
    track("request_access_open", { role: "Vendor" });
    track("support_request_submit");
    expect(window.dataLayer).toEqual([
      { event: "request_access_open", role: "Vendor" },
      { event: "support_request_submit" },
    ]);
  });
});

describe("contactMethod", () => {
  it.each([
    ["tel:+233245452066", "phone"],
    ["https://wa.me/233245452066", "whatsapp"],
    ["https://api.whatsapp.com/send?phone=233", "whatsapp"],
    ["mailto:support@afram.co", "email"],
  ])("%s is %s", (href, method) => {
    expect(contactMethod(href)).toBe(method);
  });

  it("ignores other links", () => {
    expect(contactMethod("https://afram.co/help")).toBeNull();
    expect(contactMethod("https://example.com/wa.me/1")).toBeNull();
  });
});

describe("event catalogue", () => {
  it("names events in snake_case, as GA4 expects", () => {
    for (const name of ANALYTICS_EVENT_NAMES) expect(name).toMatch(/^[a-z][a-z0-9_]{0,39}$/);
  });

  it("is documented in the README", () => {
    const readme = readFileSync("README.md", "utf8");
    for (const name of ANALYTICS_EVENT_NAMES) expect(readme).toContain(`\`${name}\``);
  });
});
