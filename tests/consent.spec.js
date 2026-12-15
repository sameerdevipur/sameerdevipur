import { expect, test } from "@playwright/test";

// Keep tests off the live analytics property, including after an explicit opt-in.
test("consent can be granted, withdrawn, and saved as declined", async ({ page }) => {
  const requests = [];
  await page.route("https://www.googletagmanager.com/**", async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });

  await page.goto("/privacy.html");
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Allow analytics" }).click();
  await expect.poll(() => requests.length).toBe(1);
  await expect(page.locator("#analytics-status")).toContainText("currently allowed");

  await page.evaluate(() => {
    document.cookie = "_ga=test; path=/";
  });
  await page.getByRole("button", { name: "Change analytics preference" }).click();
  await expect(page.getByRole("button", { name: "Decline analytics" })).toBeFocused();
  expect(await page.evaluate(() => document.cookie)).not.toContain("_ga=");
  await page.getByRole("button", { name: "Decline analytics" }).click();
  await page.reload();
  await expect(page.locator("#analytics-status")).toContainText("currently disabled");
  await expect(page.locator("#analytics-consent")).toBeHidden();
  expect(requests).toHaveLength(1);
});

test("Global Privacy Control overrides saved consent", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("analytics-consent", "granted");
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
  });
  await page.route("https://www.googletagmanager.com/**", (route) => route.abort());
  await page.goto("/privacy.html");

  await expect(page.locator("#analytics-status")).toContainText("Global Privacy Control");
  await expect(page.locator("[data-reset-consent]")).toBeHidden();
  await expect(page.locator("#analytics-consent")).toBeHidden();
  await expect(page.locator("script[data-analytics-id]")).toHaveCount(0);
});
