import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

const source = "https://epayment.judiciary.gov.ph/AssessmentCalculator";
const script = readFileSync("tools/capture.js", "utf8");
const request = {
  selector: "#target",
  field: "province",
  dependsOn: ["serviceType", "courtType"],
  parents: { serviceType: "demo", courtType: "test" },
  complete: true,
};

async function fixture(page: Page, body: string) {
  await page.route("**/*", (route) =>
    route.fulfill({ contentType: "text/html", body }),
  );
  await page.context().setOffline(true);
  await page.goto(source + "?ignored=demo");
  await page.evaluate("window.capture = " + script);
}

test("native dropdown settles after replacement, preserves composite context and throttles", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2026-01-01T00:00:00Z"));
  await fixture(
    page,
    '<label for="target">Demo</label><select id="target"><option>Pending</option></select>',
  );
  await page.evaluate(() => {
    setTimeout(() => {
      document.querySelector("select")!.innerHTML =
        '<option value="1">Alpha</option><option disabled hidden value="2">Beta</option>';
    }, 450);
  });
  expect(
    await page.evaluate("window.capture(" + JSON.stringify(request) + ")"),
  ).toMatchObject({
    field: "province",
    label: "Demo",
    parents: request.parents,
    source,
    complete: true,
    options: [
      { id: "1", order: 0, label: "Alpha", visible: true, enabled: true },
      { id: "2", order: 1, label: "Beta", visible: false, enabled: false },
    ],
  });
  await expect(page.evaluate("window.capture({})")).rejects.toThrow(
    "Wait five seconds",
  );
});

test("custom list does not imply enumeration or invent IDs", async ({
  page,
}) => {
  await fixture(
    page,
    `<button id="target" role="combobox" aria-controls="list" aria-label="Demo"></button>
    <div id="list" role="listbox"><div role="option" data-value="x">Alpha</div>
    <div role="option" aria-disabled="true">Beta</div></div>`,
  );
  expect(
    await page.evaluate("window.capture(" + JSON.stringify(request) + ")"),
  ).toMatchObject({
    complete: false,
    options: [
      { id: "x", visible: true },
      { id: null, enabled: false },
    ],
  });
});

for (const [body, error] of [
  ['<div role="dialog">Review</div>', "Stop for owner"],
  ['<input id="target">', "one known catalogue"],
  [
    '<select id="target" aria-label="Demo"><option>@</option></select>',
    "Inspect option",
  ],
]) {
  test("rejects " + error, async ({ page }) => {
    await fixture(page, body);
    await expect(
      page.evaluate("window.capture(" + JSON.stringify(request) + ")"),
    ).rejects.toThrow(error);
  });
}

test("rejects missing parent", async ({ page }) => {
  await fixture(page, "");
  await expect(
    page.evaluate(
      "window.capture(" + JSON.stringify({ ...request, parents: {} }) + ")",
    ),
  ).rejects.toThrow("dependencies");
});
