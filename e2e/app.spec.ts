import { test, expect } from "@playwright/test";
test("mobile search stays local and withholds unverified steps", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const external: string[] = [];
  await page.route("**/*", (route) => {
    if (new URL(route.request().url()).origin === baseURL)
      return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto("/");
  const input = page.getByRole("textbox");
  await input.focus();
  await page.context().setOffline(true);
  await input.fill(
    "notary book for non-NCR in Mandaue <img src=x onerror=evil>",
  );
  await input.press("Enter");
  await expect(page.getByText("Route not yet verified")).toBeVisible();
  await expect(page.locator("ol,img,fieldset")).toHaveCount(0);
  await expect(page.locator("section")).toContainText("Mandaue");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.getByText("Edit search").click();
  await expect(input).toBeFocused();
  await input.fill("motion or civil case");
  await input.press("Enter");
  await page.getByRole("button", { name: "Case filing", exact: true }).click();
  await expect(page.locator("section")).toContainText("case filings");
  await page.getByText("← Back").click();
  await expect(
    page.getByRole("group", { name: "Which transaction do you mean?" }),
  ).toBeVisible();
  await page.getByText("Reset", { exact: true }).click();
  await expect(input).toHaveValue("");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(external).toEqual([]);
});

test("seven screens, backtracking and unsupported variants", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.context().setOffline(true);
  const choose = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await choose("Notarial register book in Mandaue");
  await choose("Individual");
  await choose("No");
  const chart = page.getByRole("list", { name: "Navigation flowchart" });
  await expect(chart.getByRole("listitem")).toHaveCount(7);
  await expect(chart).toContainText("Notary Book Costs");
  await expect(chart).toContainText("Stop here before Confirm");
  await expect(page.getByRole("button", { name: "Confirm" })).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await choose("← Back");
  await choose("Yes");
  await expect(chart).toHaveCount(0);
  await expect(page.getByText("Route not yet verified")).toBeVisible();
  await choose("← Back");
  await choose("← Back");
  await choose("Juridical");
  await expect(chart).toHaveCount(0);
  await expect(page.getByText("Route not yet verified")).toBeVisible();
});

test("certification only describes the page field and uses placeholder totals", async ({
  page,
}) => {
  await page.goto("/");
  await page.context().setOffline(true);
  const choose = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await choose("Certifying Copies of Document Fee in Mandaue");
  await choose("Individual");
  await choose("No");
  const steps = page.locator("ol li");
  await expect(steps).toHaveCount(7);
  await expect(steps.nth(4)).toContainText("Number of Pages");
  await expect(steps.nth(5)).toContainText("₱XX.XX");
  await expect(page.locator("input")).toHaveCount(1);
  await choose("Mediation fee in Mandaue");
  await expect(page.locator("section")).toContainText("L2");
  await expect(page.locator("ol")).toHaveCount(0);
  await expect(page.locator("section")).not.toContainText("₱XX.XX");
});
