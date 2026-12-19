import { expect, it } from "vitest";
import raw from "../data/catalog.json";
import trace from "../data/observations/certification.json";
import { parseCatalog, coverageReport } from "./model";
import { resolve } from "./resolve";

const d = parseCatalog(raw);
const q = "Certifying Copies of Document Fee in Mandaue";
const answers = { payorType: "0", withFeeExemption: "no" };
it("replays the certification evidence without collecting page counts", () => {
  expect(resolve(q, {}, d).question?.key).toBe("payorType");
  expect(resolve(q, { payorType: "0" }, d).question?.key).toBe(
    "withFeeExemption",
  );
  const r = resolve(q, answers, d);
  expect(r).toMatchObject({
    status: "resolved",
    level: "L4",
    requirements: ["Number of Pages"],
    preview: [],
  });
  expect(r.evidence).toContain("cert-trace");
  expect(r.steps).toHaveLength(7);
  for (const screen of trace.screens) {
    const step = r.steps[screen.step - 1];
    expect(step.split("\n")[0]).toBe(screen.title);
    for (const value of Object.values(screen.selections))
      expect(step).toContain(value);
    for (const label of screen.requiredAfterNo ?? [])
      expect(step).toContain(label);
  }
  expect(r.steps[4]).toContain("With Fee Exemption → No");
  for (const total of r.steps.slice(5)) expect(total).toContain("₱XX.XX");
  expect(r.steps.join(" ")).not.toMatch(/₱\s*\d|PHP\s*\d|@/);
  expect(
    resolve("notary book Mandaue", answers, d).steps.join(" "),
  ).not.toContain("Number of Pages");
});
it.each<Record<string, string>>([
  { payorType: "1" },
  { payorType: "0", withFeeExemption: "yes" },
])("withholds unverified certification conditions", (a) => {
  expect(resolve(q, a, d)).toMatchObject({
    status: "coverage_gap",
    steps: [],
    requirements: [],
  });
});
it("shows partial evidence without inheriting instructions", () => {
  expect(coverageReport(d).levels).toEqual({ L1: 5, L2: 14, L3: 0, L4: 2 });
  expect(resolve("file case", {}, d)).toMatchObject({ level: "L1", steps: [] });
  for (const query of [
    "certified copy with archived search in Mandaue",
    "mediation fee Mandaue",
    "notice of garnishment Mandaue",
  ]) {
    const r = resolve(query, {}, d);
    expect(r).toMatchObject({
      status: "coverage_gap",
      level: "L2",
      steps: [],
      requirements: [],
    });
    expect(r.preview).toHaveLength(9);
    expect(r.preview.join(" ")).not.toMatch(
      /Applicant|Notary Book Costs|Number of Pages|Next/,
    );
  }
  expect(resolve("mediation fee Manila", {}, d).preview).toEqual([]);
});
it("requires evidence for L3 and keeps requirements separate from a full route", () => {
  const sample = structuredClone(d);
  const c = sample.coverage.find((c) => c.intent === "mediation")!;
  c.level = "L3";
  expect(() => parseCatalog(sample)).toThrow();
  c.navigation!.source = "mandaue";
  c.navigation!.requirements = ["Synthetic field"];
  expect(
    resolve("mediation fee Mandaue", {}, parseCatalog(sample)),
  ).toMatchObject({
    status: "coverage_gap",
    level: "L3",
    requirements: ["Synthetic field"],
    steps: [],
  });
  c.level = "L4";
  expect(() => parseCatalog(sample)).toThrow();
});
it("clarifies generic copies rather than defaulting to one fee", () => {
  const query = "certified copies in Mandaue";
  expect(resolve(query, {}, d).question?.key).toBe("intent");
  expect(resolve(query, { ...answers, intent: "certifying" }, d).status).toBe(
    "resolved",
  );
  expect(resolve(query, { intent: "certifying-search" }, d).level).toBe("L2");
});
it("repeats 1,000 offline resolutions with stable results", () => {
  const cases = [
    q,
    "notary book Mandaue",
    "mediation fee Mandaue",
    "court clearance",
    "subpoena Mandaue",
  ];
  const golden = cases.map((query) =>
    JSON.stringify(resolve(query, answers, d)),
  );
  for (let i = 0; i < 1000; i++) {
    const index = i % cases.length;
    expect(JSON.stringify(resolve(cases[index], answers, d))).toEqual(
      golden[index],
    );
  }
});

it.each(["Other Collections", "Others"])(
  "lists %s without assigning a case type or route",
  (label) => {
    expect(resolve(label + " in Mandaue", {}, d)).toMatchObject({
      level: "L1",
      status: "coverage_gap",
      preview: ["Case Category → " + label],
      steps: [],
      requirements: [],
      routeIds: [],
    });
    expect(resolve(label + " in Manila", {}, d)).toMatchObject({
      status: "coverage_gap",
      preview: [],
      steps: [],
    });
  },
);
