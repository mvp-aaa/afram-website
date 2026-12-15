import { expect, test } from "@playwright/test";

/* Marketing's browse filters: Location, Property type, Bedrooms and Price.
   Bedrooms comes up for Apartment and House only. */
test("bedrooms comes up for homes only, and the choice is kept in the URL", async ({ page }) => {
  await page.goto("/properties");
  const bedrooms = page.getByRole("button", { name: /^Bedrooms:/ });
  const category = page.getByRole("group", { name: "Category" });

  await page.getByRole("button", { name: /^Property type:/ }).click();
  await expect(bedrooms).toHaveCount(0);
  await category.getByRole("button", { name: "Commercial" }).click();
  await expect(bedrooms).toHaveCount(0);
  await category.getByRole("button", { name: "Apartment" }).click();
  await expect(bedrooms).toBeVisible();
  await category.getByRole("button", { name: "House" }).click();
  await page.getByRole("option", { name: "Villa" }).click();
  await page.getByRole("button", { name: "Done" }).click();

  await bedrooms.click();
  await page.getByRole("button", { name: "4+" }).click();
  await expect(page).toHaveURL(/\/properties\?type=house&subtype=villa&bedrooms=4$/);
});

test("a filtered link opens filtered, and each chip takes its filter off", async ({ page }) => {
  await page.goto("/properties/map?type=house&bedrooms=3");
  await expect(page.getByRole("button", { name: "Property type: Any house" })).toBeVisible();
  await page.getByRole("button", { name: "Remove filter: 3 bedrooms" }).click();
  await expect(page).toHaveURL(/\/properties\/map\?type=house$/);
  await page.getByRole("button", { name: "Remove filter: House · Any" }).click();
  await expect(page.getByRole("button", { name: /^Bedrooms:/ })).toHaveCount(0);
  await expect(page).toHaveURL(/\/properties\/map$/);
});
