import { readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";

for (const path of ["/", "/music/mmatbs.html"]) {
  test(`primary navigation, theme, and consent work without early analytics on ${path}`, async ({
    page,
  }) => {
    const analyticsRequests = [];
    page.on("request", (request) => {
      if (/google-analytics|googletagmanager|doubleclick/.test(request.url())) {
        analyticsRequests.push(request.url());
      }
    });

    await page.goto(path);
    await expect(page.locator("nav[aria-label='Primary navigation']")).toBeVisible();
    await expect(page.locator("#analytics-consent")).toBeVisible();
    expect(analyticsRequests).toEqual([]);

    const themeToggle = page.locator("#theme-toggle");
    await themeToggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(themeToggle).toHaveAttribute("aria-pressed", "true");
    await themeToggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await page.getByRole("button", { name: "Decline analytics" }).click();
    await expect(page.locator("#analytics-consent")).toBeHidden();
    expect(analyticsRequests).toEqual([]);
  });
}

test("disclosures expose state and content accessibly", async ({ page }) => {
  await page.goto("/games.html");
  const firstButton = page.locator(".read-more-btn").first();
  const panelId = await firstButton.getAttribute("aria-controls");

  await expect(firstButton).toHaveAttribute("aria-expanded", "false");
  await firstButton.click();
  await expect(firstButton).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(`#${panelId}`)).toBeVisible();
  await firstButton.click();
  await expect(page.locator(`#${panelId}`)).toBeHidden();
});

// Follow the generated site so future articles get the same coverage automatically.
test("every page loads its assets and fits the viewport", async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  page.on("requestfailed", (request) => errors.push(request.url()));

  const pages = readdirSync("_site", { recursive: true }).filter((file) => file.endsWith(".html"));
  expect(pages).toContain("index.html");

  for (const file of pages) {
    await page.goto("/" + file);
    await expect(page.locator("main h1"), file).toHaveCount(1);

    const overflow = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(overflow, file).toBe(false);
  }

  expect(errors).toEqual([]);
});

test("navigation opens on small screens and preserves the theme across pages", async ({ page }) => {
  await page.goto("/");
  await page.locator("#theme-toggle").click();
  const menu = page.locator("#menu-toggle");
  const travel = page.locator("#nav-links").getByRole("link", { name: "Travel Diary" });

  if (page.viewportSize().width <= 928) {
    await expect(travel).toBeHidden();
    await menu.click();
    await expect(travel).toBeVisible();
    await travel.press("Escape");
    await expect(menu).toBeFocused();
    await expect(travel).toBeHidden();
    await menu.click();
  }

  await travel.click();
  await expect(page).toHaveURL(/travel\.html$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.locator(".entry-list").getByRole("link", { name: /Japan/ }).click();
  await expect(page.getByRole("heading", { name: "Japan" })).toBeVisible();
  await page.getByRole("link", { name: "Back to Travel Diary" }).click();
  await expect(page).toHaveURL(/travel\.html$/);
});

test("homepage sections lead to the research, games and archive", async ({ page }) => {
  await page.goto("/");
  await page
    .locator(".features")
    .getByRole("link", { name: /Lab Notes/ })
    .click();
  await expect(page.locator("figure")).toHaveCount(2);
  await expect(page.getByText("Which light went missing?")).toBeVisible();

  await page.locator(".brand").click();
  await page
    .locator(".features")
    .getByRole("link", { name: /Side Quests/ })
    .click();
  await page.getByRole("link", { name: /Games Open worlds/ }).click();
  await expect(page.locator(".game-entry").first()).toBeVisible();
  await page.locator(".back-link").click();
  await page.getByRole("link", { name: /Blog archive/ }).click();
  await page.locator(".entry-list a").first().click();
  await expect(page.locator(".article-meta time")).toHaveCount(2);
});

test("blocked storage does not break interactions", async ({ page }) => {
  await page.addInitScript(() => {
    for (const storage of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(window, storage, {
        get() {
          throw new Error("Storage is blocked");
        },
      });
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Replay greetings" }).press("Enter");
  await expect(page.getByRole("button", { name: "Stop greetings" })).toBeVisible();
  await page.getByRole("button", { name: "Decline analytics" }).click();
  await expect(page.locator("#analytics-consent")).toBeHidden();
  await page.locator("#theme-toggle").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the homepage keeps its original greeting", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#welcome")).toHaveAccessibleName("Hi, I’m Sameer.");
    await expect(page.locator(".greeting-hi")).toHaveCSS("opacity", "1");
    await expect(page.locator(".greeting-replay")).toBeHidden();
  });

  test("navigation and game notes remain readable", async ({ page }) => {
    await page.goto("/games.html");
    await expect(page.locator("#nav-links")).toBeVisible();
    await expect(page.locator("#theme-toggle")).toBeHidden();
    await expect(page.locator(".expand-content").first()).toBeVisible();
    await expect(page.locator(".read-more-btn").first()).toBeHidden();
    await expect(page.locator("#analytics-consent")).toBeHidden();
  });
});
