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

async function fixture(page: Page, body: string, step = 2) {
  await page.route("**/*", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<div role="progressbar">${step}/7</div>${body}`,
    }),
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
    '<label for="target">Province</label><select id="target"><option>Pending</option></select>',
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
    label: "Province",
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
    `<button id="target" role="combobox" aria-controls="list" aria-label="Province"></button>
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
    '<select id="target" aria-label="Province"><option>@</option></select>',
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

test("batch reads the existing lists without requests or personal controls", async ({
  page,
}) => {
  await fixture(
    page,
    `<select aria-label="Case Category*" id="category"><option value="0">Alpha</option></select>
 <select aria-label="Case Type" id="kind"><option value="2">Beta</option></select>
 <input id="private" value="synthetic"><select aria-label="Account"><option>@</option></select>`,
    3,
  );
  const network: string[] = [];
  page.on("request", (r) => network.push(r.url()));
  await page.evaluate(() => {
    Object.defineProperty(document.querySelector("#private"), "value", {
      get() {
        throw Error("Private input read");
      },
    });
    for (const event of ["change", "input", "click", "submit"])
      document.addEventListener(
        event,
        () => (document.body.dataset.changed = "yes"),
      );
  });
  const batch = [
    { ...request, selector: "#category", field: "caseCategory" },
    {
      ...request,
      selector: "#kind",
      field: "caseType",
      parents: { ...request.parents, caseCategory: "0" },
      dependsOn: [...request.dependsOn, "caseCategory"],
    },
  ];
  const rows = await page.evaluate<{ observedAt: string }[]>(
    "window.capture(" + JSON.stringify(batch) + ")",
  );
  expect(rows).toMatchObject([
    { step: 3, field: "caseCategory", options: [{ label: "Alpha" }] },
    {
      step: 3,
      field: "caseType",
      parents: { caseCategory: "0" },
      options: [{ label: "Beta" }],
    },
  ]);
  expect(rows[0].observedAt).toEqual(rows[1].observedAt);
  expect(network).toEqual([]);
  expect(await page.locator("body").getAttribute("data-changed")).toBeNull();
});

test("rejects later screens even if a catalogue list is present", async ({
  page,
}) => {
  await fixture(page, '<select id="target" aria-label="Province"></select>', 4);
  await expect(
    page.evaluate("window.capture(" + JSON.stringify(request) + ")"),
  ).rejects.toThrow("outside screens");
});
test("rejects a mismatched label before reading options", async ({ page }) => {
  await fixture(
    page,
    '<select id="target" aria-label="Account"><option>@</option></select>',
  );
  await expect(
    page.evaluate("window.capture(" + JSON.stringify(request) + ")"),
  ).rejects.toThrow("Unexpected catalogue label");
});
