import { expect, test } from "@playwright/test";

/* AFX-LST-059: the Price bands read in dollars ("Under $100,000") over
   listings priced in GHS. They must name the listings' currency, and a band
   must return only listings whose price falls inside it.

   On the map, whose list shows results while /properties has them paused. */
test("price bands use the listings' currency and filter by it", async ({ page }) => {
  await page.goto("/properties/map");
  await page.getByRole("button", { name: /^Price:/ }).click();

  const bands = [
    "Under GHS 100,000",
    "GHS 100,000 – GHS 300,000",
    "GHS 300,000 – GHS 600,000",
    "Over GHS 600,000",
  ];
  const options = (await page.getByRole("option").allTextContents()).slice(1);
  // Intl puts a no-break space after the currency code.
  expect(options.map((label) => label.replace(/\u00a0/g, " "))).toEqual(bands);

  await page.getByRole("option", { name: "GHS 300,000 – GHS 600,000" }).click();
  await expect(page).toHaveURL(/price_min=300000&price_max=600000/);

  const prices = page
    .locator("main li button")
    .filter({ visible: true })
    .getByText(/^GHS\s/);
  await expect(prices.first()).toBeVisible();
  for (const text of await prices.allTextContents()) {
    const amount = Number(text.replace(/[^\d.]/g, ""));
    expect(amount).toBeGreaterThanOrEqual(300_000);
    expect(amount).toBeLessThanOrEqual(600_000);
  }
});
