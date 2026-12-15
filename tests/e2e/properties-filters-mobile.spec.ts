import { devices, expect, test } from "@playwright/test";

test.use({ ...devices["Pixel 7"] });

test("the Filters sheet rises from the bottom and applies a choice as it is made", async ({
  page,
}) => {
  await page.goto("/properties/map");
  await page.getByRole("button", { name: /^Filters/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filters" });
  const atBottom = await sheet.evaluate(
    (el) => Math.abs(el.getBoundingClientRect().bottom - window.innerHeight) <= 1,
  );
  expect(atBottom).toBe(true);

  await sheet.getByRole("button", { name: /^Property type/ }).click();
  await sheet.getByRole("button", { name: "Apartment" }).click();
  await expect(sheet.getByRole("button", { name: /^Bedrooms/ })).toBeVisible();
  await sheet.getByRole("button", { name: /^Show/ }).click();
  await expect(page.getByRole("button", { name: "Remove filter: Apartment" })).toBeVisible();
});
