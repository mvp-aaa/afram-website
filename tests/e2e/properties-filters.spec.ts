import { expect, test } from "@playwright/test";

/* Marketing's browse filters: Location, Property type, Bedrooms and Price.
   Bedrooms comes up for Apartment and House only. */
test("bedrooms comes up for homes only, and the choice follows you to the map", async ({
  page,
}) => {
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
  await expect(page).toHaveURL(/type=house&subtype=villa&bedrooms=4/);

  await page.getByRole("link", { name: "Map" }).click();
  await expect(page).toHaveURL(/\/properties\/map\?type=house&subtype=villa&bedrooms=4/);
  await page.getByRole("button", { name: "Remove filter: House · Villa" }).click();
  await expect(bedrooms).toHaveCount(0);
  await expect(page).toHaveURL(/\/properties\/map$/);
});
