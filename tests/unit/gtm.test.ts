import { afterEach, describe, expect, it, vi } from "vitest";

import { ALL_OFF, ALL_ON, COOKIE_CONSENT_NAME } from "@/lib/cookie-consent";
import { getGtmId, gtmBootstrapScript, toGoogleConsent, updateGoogleConsent } from "@/lib/gtm";

describe("getGtmId", () => {
  it("is null when unset or blank", () => {
    expect(getGtmId(undefined)).toBeNull();
    expect(getGtmId("")).toBeNull();
    expect(getGtmId("  ")).toBeNull();
  });

  it("accepts a container id", () => {
    expect(getGtmId("GTM-TEST123")).toBe("GTM-TEST123");
    expect(getGtmId(" GTM-ABC12 ")).toBe("GTM-ABC12");
  });

  it("rejects anything that isn't a container id", () => {
    expect(getGtmId("G-ABC123")).toBeNull();
    expect(getGtmId('GTM-1";alert(1)//')).toBeNull();
  });
});

describe("toGoogleConsent", () => {
  it("denies everything when nothing is chosen", () => {
    expect(Object.values(toGoogleConsent(ALL_OFF))).toEqual(Array(6).fill("denied"));
  });

  it("grants only what the visitor allowed", () => {
    expect(toGoogleConsent({ ...ALL_OFF, analytics: true })).toEqual({
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "granted",
      functionality_storage: "denied",
      personalization_storage: "denied",
    });
  });
});

describe("gtmBootstrapScript", () => {
  afterEach(() => {
    delete window.dataLayer;
    delete window.gtag;
    document.head.innerHTML = "";
    document.cookie = `${COOKIE_CONSENT_NAME}=; Max-Age=0; Path=/`;
  });

  const run = () => new Function(gtmBootstrapScript("GTM-TEST123"))();
  const commands = () => (window.dataLayer ?? []).map((e) => Array.from(e as ArrayLike<unknown>));

  it("defaults consent to denied, then loads the container", () => {
    run();
    const [first] = commands();
    expect(first[0]).toBe("consent");
    expect(first[1]).toBe("default");
    expect(first[2]).toMatchObject({ analytics_storage: "denied", ad_storage: "denied" });
    expect(window.dataLayer?.at(-1)).toMatchObject({ event: "gtm.js" });
    expect(document.head.querySelector("script")?.src).toBe(
      "https://www.googletagmanager.com/gtm.js?id=GTM-TEST123",
    );
  });

  it("applies a saved choice before the container loads", () => {
    const saved = { v: 1, at: new Date().toISOString(), choices: ALL_ON };
    document.cookie = `${COOKIE_CONSENT_NAME}=${encodeURIComponent(JSON.stringify(saved))}; Path=/`;
    run();
    expect(commands()[1]).toEqual(["consent", "update", toGoogleConsent(ALL_ON)]);
  });
});

describe("updateGoogleConsent", () => {
  afterEach(() => {
    delete window.gtag;
  });

  it("does nothing without GTM", () => {
    expect(() => updateGoogleConsent(ALL_ON)).not.toThrow();
  });

  it("passes the choice on to gtag", () => {
    window.gtag = vi.fn();
    updateGoogleConsent(ALL_ON);
    expect(window.gtag).toHaveBeenCalledWith("consent", "update", toGoogleConsent(ALL_ON));
  });
});
