import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync, mkdirSync } from "node:fs";
const shots = process.env.SHOTS || "test-results/screens";
const taj = "/explore/uttar-pradesh/agra/taj-mahal";
async function shot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: shots + "/" + name + ".png", timeout: 30000 });
}
test("time previews, cloud motion, media, slide controls and responsive composition", async ({
  page,
}) => {
  test.setTimeout(250000);
  await page.goto("/");
  await expect(page.locator(".greeting")).toBeVisible();
  const hero = page.locator(".hero"),
    land = page.locator(".land"),
    cloud = page.locator(".cloud.mid");
  for (const mode of ["Evening", "Morning", "Night"]) {
    await page.getByLabel(mode, { exact: true }).click();
    await expect(hero).toHaveAttribute("data-mode", mode.toLowerCase());
    await page.waitForTimeout(3350);
    await shot(page, mode.toLowerCase());
    if (mode === "Evening") {
      const x = (await cloud.boundingBox())!.x,
        rect = await land.boundingBox();
      await page.waitForTimeout(1700);
      await shot(page, "cloud-motion");
      expect((await cloud.boundingBox())!.x).toBeLessThan(x);
      expect(await land.boundingBox()).toEqual(rect);
    }
  }
  await page.reload();
  await expect(hero).toHaveAttribute("data-mode", "night");
  await page.getByLabel("Reset to Auto").click();
  expect(await page.evaluate(() => localStorage.preview)).toBe("auto");
  await page.getByText("Watch Movie").click();
  await page.getByLabel("Pause", { exact: true }).click();
  await page.getByLabel("Play", { exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.getByLabel("Next destination").click();
  await expect(page.locator(".landmark h2")).toHaveText("Hawa Mahal");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".landmark h2")).toHaveText("Taj Mahal");
  await page.getByLabel("Evening", { exact: true }).click();
  await page.waitForTimeout(3100);
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await shot(page, "width-" + width);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  writeFileSync(
    shots + "/accessibility.json",
    JSON.stringify(axe.violations, null, 2),
  );
  console.log(
    "axe",
    axe.violations.map((x) => x.id),
  );
  expect(axe.violations).toHaveLength(0);
});
test("time rollover and accessibility fallbacks", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-16T14:59:00") });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/scenes/taj.webp", (r) => r.abort());
  await page.goto("/");
  await expect(page.locator(".hero")).toHaveAttribute("data-mode", "morning");
  await expect(page.locator(".alternate")).toHaveAttribute(
    "src",
    "/images/taj-mahal.webp",
  );
  expect(
    await page
      .locator(".cloud.far")
      .evaluate((x) => getComputedStyle(x).animationName),
  ).toBe("none");
  await page.clock.fastForward(61000);
  await expect(page.locator(".hero")).toHaveAttribute("data-mode", "evening");
  await page.clock.setSystemTime(new Date("2026-12-16T19:00:00"));
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect(page.locator(".hero")).toHaveAttribute("data-mode", "night");
  await page.clock.setSystemTime(new Date("2026-12-16T23:59:55"));
  await page.clock.fastForward(10000);
  await expect(page.locator(".hero")).toHaveAttribute("data-mode", "night");
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = new Proxy(
      HTMLCanvasElement.prototype.getContext,
      {
        apply(target, obj, args) {
          return args[0].startsWith("webgl")
            ? null
            : Reflect.apply(target, obj, args);
        },
      },
    );
    sessionStorage.setItem("skipped", "1");
  });
  await page.goto("/explore");
  await expect(page.getByLabel("2D India map")).toBeVisible();
});
test("personalised exploration to district, interests, real 3D and directions", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Explore More").click();
  await page.getByLabel("Your name").fill("Asha");
  await page.locator("dialog .primary").click();
  await expect(page.getByText("Namaste, Asha!")).toBeVisible();
  await expect(page.getByText(/Drag to tilt/)).toBeVisible();
  await shot(page, "state-explorer");
  await page
    .locator(".stateList")
    .getByText("Uttar Pradesh", { exact: true })
    .click();
  await expect(page.locator("h1")).toHaveText("Uttar Pradesh");
  await expect(page.getByText(/Drag to tilt/)).toBeVisible();
  await shot(page, "district-explorer");
  await page.locator(".stateList").getByText("Agra", { exact: true }).click();
  await page.getByRole("button", { name: "Monuments", exact: true }).click();
  await page.getByText("Show matches").click();
  await page.waitForTimeout(1300);
  await shot(page, "discovery");
  await page
    .locator('.cards a[href="' + taj + '"]')
    .first()
    .click();
  await expect(page.locator("h1")).toHaveText("Taj Mahal");
  const orbit = page.getByRole("button", { name: "Auto orbit" });
  await orbit.scrollIntoViewIfNeeded();
  await expect(orbit).toBeVisible();
  await orbit.click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByRole("button", { name: "Reset view" }).click();
  await page
    .locator("canvas")
    .first()
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await shot(page, "taj-viewer");
  await page.getByRole("button", { name: "Geographic site model" }).click();
  await expect(page.getByText(/Geographic reconstruction/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset view" })).toBeVisible();
  await shot(page, "geographic");
  await expect(page.getByText("Directions")).toHaveAttribute(
    "href",
    /google.com/,
  );
  await page.getByText("Add to itinerary").click();
  await expect(page.locator(".stop a").first()).toContainText("Taj Mahal");
});
test("Bharat Guide, planner, account, favourites, export and SEO", async ({
  page,
  request,
}) => {
  const email = "b360-" + Date.now() + "@example.invalid",
    password = crypto.randomUUID();
  await page.goto("/profile");
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Saira");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Password/).fill(password);
  await page.getByText("Register", { exact: true }).click();
  await expect(page.getByText("Namaste, Saira!")).toBeVisible();
  await page.goto(taj);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Saved", exact: true }),
  ).toBeVisible();
  await page.goto("/travel-planner");
  await page.getByRole("combobox", { name: "District" }).selectOption("118");
  await page.getByRole("combobox", { name: "Trip length" }).selectOption("2");
  await page.getByText("Generate itinerary").click();
  await expect(page.locator(".stop a").first()).toContainText("Taj Mahal");
  await shot(page, "planner");
  await page.getByLabel("Ask Bharat Guide").fill("Taj Mahal");
  await page.getByRole("button", { name: "Ask" }).click();
  await expect(page.locator(".guide a").first()).toContainText("Taj Mahal");
  await page.getByLabel("Trip name").fill("Agra weekend");
  await page.getByText("Save trip").click();
  await expect(page.getByText("Saved to your profile.")).toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByText("Download").click();
  expect((await dl).suggestedFilename()).toContain("Bharat360");
  await page.goto("/profile");
  await expect(page.getByText(/Agra weekend/)).toBeVisible();
  await expect(page.locator(".cards h3").first()).toContainText("Taj Mahal");
  await page.getByText("Sign out").click();
  await page.waitForURL("**/");
  const res = await request.post("/api/login", { data: { email, password } });
  expect(res.status()).toBe(200);
  await request.post("/api/logout", { data: {} });
  expect(
    (
      await request.post("/api/favourite", {
        data: { place: "taj-mahal", save: true },
      })
    ).status(),
  ).toBe(401);
  for (const url of [
    "/robots.txt",
    "/sitemap.xml",
    "/maps-index/pages",
    "/maps-index/places",
    "/sources",
    "/gallery",
    "/about",
    "/experiences/monuments",
    "/guides/taj-mahal",
    "/hi",
  ]) {
    expect((await request.get(url)).ok(), url).toBeTruthy();
  }
  const source = await (await request.get(taj)).text();
  expect(source).toContain("TouristAttraction");
  expect(source).toContain('rel="canonical"');
  expect(source).toContain("Made by Yash");
});
test("measure homepage navigation", async ({ page }) => {
  mkdirSync(shots, { recursive: true });
  const metrics = [];
  for (let i = 0; i < 3; i++) {
    await page.goto("/");
    await page.waitForTimeout(1700);
    metrics.push(
      await page.evaluate(() => {
        const n = performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming;
        return {
          ttfbMs: Math.round(n.responseStart),
          loadMs: Math.round(n.loadEventEnd),
          firstContentfulPaintMs: performance.getEntriesByName(
            "first-contentful-paint",
          )[0]?.startTime,
          resourceBytes: performance
            .getEntriesByType("resource")
            .reduce(
              (a, b) => a + (b as PerformanceResourceTiming).transferSize,
              0,
            ),
        };
      }),
    );
  }
  writeFileSync(shots + "/performance.json", JSON.stringify(metrics, null, 2));
});
