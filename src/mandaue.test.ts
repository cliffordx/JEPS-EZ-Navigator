import { expect, it } from "vitest";
import raw from "../data/catalog.json";
import observation from "../data/observations/mandaue.json";
import { parseCatalog } from "./model";
import { resolve } from "./resolve";
const d = parseCatalog(raw);
const answers = { payorType: "0", withFeeExemption: "no" };
const query = "notarial register book in Mandaue";
it.each([
  query,
  "ｎＯＴＡＲＩＡＬ REGiSTER—book, Mandaue City",
  "Notary Book Costs Mandaue",
  "notary book Mandaue City Cebu",
])("matches all seven observed screens for %s", (q) => {
  expect(resolve(q, {}, d).question?.key).toBe("payorType");
  expect(resolve(q, { payorType: "0" }, d).question?.key).toBe(
    "withFeeExemption",
  );
  const result = resolve(q, answers, d);
  expect(result.status).toBe("resolved");
  expect(result.evidence).toContain("mandaue");
  expect(result.steps).toHaveLength(7);
  for (const screen of observation.screens) {
    const [title, ...lines] = result.steps[screen.step - 1].split("\n");
    expect(title).toBe(screen.title);
    expect(lines.slice(0, -1)).toEqual(
      Object.entries(screen.selections).map(([field, value]) => {
        const c = d.contexts.find((c) => c.field === field)!;
        expect([c.confirmed].flat()).toContain(result.slots[field].value);
        return c.label.replace(/\*$/, "") + " → " + value;
      }),
    );
    for (const label of [screen.totalLabel, screen.action, screen.stopBefore])
      if (label) expect(lines.at(-1)).toContain(label);
  }
  expect(result.steps.join(" ")).not.toMatch(/₱(?!XX\.XX)|PHP\s*\d|@|\b\d{7}/);
});
it("requires the exact location before guiding", () => {
  for (const q of ["notary book", "notarial register in Cebu"]) {
    expect(resolve(q, {}, d).question?.key).toBe("place");
    expect(resolve(q, { ...answers, place: "mandaue" }, d).status).toBe(
      "resolved",
    );
    expect(resolve(q, { place: "elsewhere" }, d).status).toBe("coverage_gap");
  }
  expect(resolve("notarial register in Cebu City", answers, d).status).toBe(
    "coverage_gap",
  );
});
it.each([{ payorType: "1" }, { ...answers, withFeeExemption: "yes" }])(
  "withholds unobserved variants",
  (a) => {
    expect(resolve(query, a, d)).toMatchObject({
      status: "coverage_gap",
      steps: [],
      question: null,
    });
  },
);
it("keeps discovery-only siblings separate", () => {
  for (const i of d.intents.filter(
    (i) => d.coverage.find((row) => row.intent === i.id)?.level === "L2",
  )) {
    const result = resolve(i.label + " in Mandaue", answers, d);
    expect(result.slots.intent.value).toBe(i.id);
    expect(result.status).toBe("coverage_gap");
    expect(result.steps).toEqual([]);
  }
});
it("rejects drift in the observed path and missing decisions", () => {
  const copy = structuredClone(raw);
  copy.routes[0].selections.pop();
  expect(() => parseCatalog(copy)).toThrow();
  const changed = structuredClone(raw);
  changed.routes[0].selections[0].option = "1";
  expect(() => parseCatalog(changed)).toThrow();
  const missing = structuredClone(raw);
  missing.routes[0].confirm.pop();
  expect(() => parseCatalog(missing)).toThrow();
});
it("honours explicit conditions without repeating questions", () => {
  const r = resolve(query + " individual without a fee exemption", {}, d);
  expect(r.status).toBe("resolved");
  expect(r.slots.payorType.source).toBe("query");
  expect(resolve(query + " juridical", {}, d).status).toBe("coverage_gap");
  expect(resolve(query + " with fee exemption", {}, d).status).toBe(
    "coverage_gap",
  );
  expect(resolve(query + " individual juridical", {}, d).status).toBe(
    "conflict",
  );
});
it("keeps documentation-only clearance out of calculator instructions", () => {
  expect(resolve("Sandiganbayan clearance", {}, d)).toMatchObject({
    status: "coverage_gap",
    evidence: ["clearance"],
    steps: [],
  });
});
