import { expect, test } from "@playwright/test";

test("a stale stylesheet leaves the heading static until the next successful load", async ({
  page,
}) => {
  // Simulate the previous homepage styles, before the greeting overlay existed.
  const stylesheet = "**/assets/css/home.css*";
  await page.route(stylesheet, (route) =>
    route.fulfill({ contentType: "text/css", body: ".intro h1 { font-weight: 520; }" }),
  );
  await page.goto("/");
  const button = page.locator(".greeting-replay");
  await expect(button).toBeHidden();
  await expect(button.locator("span")).toHaveCount(0);
  await expect(page.locator("#welcome")).toHaveAccessibleName("Hi, I’m Sameer.");
  await expect(page.locator(".greeting-hi")).toHaveCSS("opacity", "1");

  await page.unroute(stylesheet);
  await page.reload();
  await expect(button).toHaveAccessibleName("Stop greetings");
  await expect(page.locator(".greeting-hi")).toHaveCSS("opacity", "0");
});

test("the full greeting cycle fits beside a stationary name and only autoplays once", async ({
  page,
}) => {
  // Record in the browser so a slow test runner cannot miss a short-lived greeting.
  await page.addInitScript(() => {
    window.greetingFrames = [];
    document.addEventListener("animationstart", (event) => {
      if (event.animationName !== "greeting-swap") return;

      const word = event.target.getBoundingClientRect();
      const name = document.querySelector("#welcome-name").getBoundingClientRect();
      const emphasis = document.querySelector("#welcome-name em").getBoundingClientRect();
      window.greetingFrames.push({
        text: event.target.textContent,
        fits: word.left >= 0 && word.right < name.left,
        position: [name.x, name.y, emphasis.x, emphasis.y],
      });
    });
  });

  await page.goto("/");
  const button = page.locator(".greeting-replay");
  const original = page.locator(".greeting-hi");
  await expect(button).toHaveAccessibleName("Stop greetings");
  await expect(original).toHaveCSS("opacity", "0");
  await expect(page.locator("#welcome")).toHaveAccessibleName("Hi, I’m Sameer.");
  await expect(button).toHaveAccessibleName("Replay greetings", { timeout: 12000 });
  await expect(original).toHaveCSS("opacity", "1");

  const { frames, resting } = await page.evaluate(() => {
    const name = document.querySelector("#welcome-name").getBoundingClientRect();
    const emphasis = document.querySelector("#welcome-name em").getBoundingClientRect();
    return { frames: window.greetingFrames, resting: [name.x, name.y, emphasis.x, emphasis.y] };
  });
  expect(frames.map((frame) => frame.text)).toEqual([
    "ನಮಸ್ಕಾರ,",
    "नमस्ते,",
    "നമസ്കാരം,",
    "வணக்கம்,",
    "నమస్కారం,",
    "Tjena,",
    "你好,",
    "こんにちは,",
    "Bonjour,",
    "Hallo,",
    "Hola,",
  ]);
  for (const frame of frames) {
    expect(frame.fits, frame.text).toBe(true);
    expect(frame.position, frame.text).toEqual(resting);
  }

  // Skip past the initial pause on the second visit without another real-time wait.
  await page.clock.install();
  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  await page.clock.fastForward(2000);
  await expect(button).toHaveAccessibleName("Replay greetings");
  await expect(original).toHaveCSS("opacity", "1");
});

test("hover or tap replays the greeting, with keyboard and reduced-motion support", async ({
  page,
  isMobile,
}) => {
  await page.addInitScript(() => window.sessionStorage.setItem("greeting-played", "1"));
  await page.goto("/");
  const button = page.locator(".greeting-replay");
  if (isMobile) await button.tap();
  else await button.hover();
  await expect(button).toHaveAccessibleName("Stop greetings");
  await button.press("Escape");
  await expect(button).toHaveAccessibleName("Replay greetings");
  await button.press("Enter");
  await expect(button).toHaveAccessibleName("Stop greetings");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(button).toBeHidden();
  await expect(page.locator(".greeting-hi")).toHaveCSS("opacity", "1");
  await page.reload();
  await expect(button).toBeHidden();
  await expect(page.locator("#welcome")).toHaveAccessibleName("Hi, I’m Sameer.");
});
