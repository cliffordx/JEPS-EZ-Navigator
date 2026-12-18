import observation from "../data/observations/request.json";
import { describe, expect, it } from "vitest";
import raw from "../data/catalog.json";
import { coverageReport, parseCatalog, type Catalog } from "./model";
import { resolve } from "./resolve";

const current = parseCatalog(raw);

describe("release catalogue", () => {
  it.each([
    ["notarial register book in Mandaue", "register", "mandaue"],
    ["ｎＯＴＡＲＩＡＬ REGiSTER—book, Mandaue City", "register", "mandaue"],
    ["rtc branch mandaue", "court", "mandaue"],
    ["file a civil case", "filing", undefined],
    ["motion for postponement in Cebu", "motion", "cebu"],
  ])("%s has no verified path", (query, intent, place) => {
    const r = resolve(query!, {}, current);
    expect(r.status).toBe("coverage_gap");
    expect(r.slots.intent.value).toBe(intent);
    expect(r.slots.place?.value).toBe(place);
    expect(r.steps).toEqual([]);
    expect(r.question).toBeNull();
    expect(r.slots).not.toHaveProperty("judicialRegion");
  });
  it("narrows geographic aliases without asserting a court classification", () => {
    expect(
      resolve("notarial book in Mandaue City, Cebu", {}, current),
    ).toMatchObject({
      status: "coverage_gap",
      slots: { place: { value: "mandaue" } },
      evidence: ["directory", "faq", "initial"],
    });
  });
  it("matches the initial observation except for the two select prompts", () => {
    const source = current.evidence.find((e) => e.id === "initial");
    expect(source).toMatchObject({
      url: observation.source,
      observedAt: observation.observedAt,
    });
    for (const { options, ...control } of observation.controls) {
      const c = current.contexts.find(
        (x) => x.field === control.field && x.evidence === source?.id,
      );
      expect(c).toMatchObject({
        ...control,
        parents: observation.parents,
        required: "unknown",
      });
      expect(options[0][0]).toBe("-1");
      expect(c?.options.map((o) => [o.id, o.label])).toEqual(options.slice(1));
    }
  });
  it("records verification separately from enumeration", () => {
    expect(coverageReport(current)).toMatchObject({
      verifiedRoutes: 0,
      observedContexts: 2,
      enumeratedContexts: 2,
    });
  });
  it.each(["asdf qwerty", "commotion", "<script>alert(1)</script>", "  "])(
    "no match %s",
    (q) => {
      expect(resolve(q, {}, current).status).toBe("no_match");
    },
  );
  it("never reflects hostile input or leaks unmatched text", () => {
    const result = JSON.stringify(
      resolve("motion <img onerror=evil> ₱999", {}, current),
    );
    expect(result).not.toMatch(/evil|img|999|₱/);
  });
  it("requires explicit clarification and rejects conflicting places", () => {
    const q = "motion or civil case";
    expect(resolve(q, {}, current).question?.options.map((x) => x.id)).toEqual([
      "filing",
      "motion",
    ]);
    expect(resolve(q, { intent: "motion" }, current).status).toBe(
      "coverage_gap",
    );
    expect(resolve(q, { intent: "other" }, current).status).toBe("conflict");
    expect(resolve("motion Manila Mandaue", {}, current).status).toBe(
      "conflict",
    );
  });
});

// Artificial catalogue only. These choices describe no JEPS transaction.
function synthetic(): Catalog {
  const visible = { visible: true, enabled: true };
  const context = {
    ...visible,
    complete: true,
    required: "yes" as const,
    evidence: "sample",
  };
  const options = (...ids: string[]) =>
    ids.map((id) => ({ id, label: id.toUpperCase(), ...visible }));
  return {
    ...current,
    places: [],
    intents: [{ id: "example", label: "Example", aliases: ["example"] }],
    coverage: [{ intent: "example", reason: "Synthetic" }],
    evidence: [
      {
        id: "sample",
        kind: "interface",
        url: "https://epayment.judiciary.gov.ph/",
        observedAt: "2026-12-18T00:00:00Z",
        scope: "Synthetic",
      },
    ],
    fields: [
      { id: "serviceType", dependsOn: [] },
      { id: "payorType", dependsOn: [] },
      { id: "courtType", dependsOn: ["serviceType", "payorType"] },
    ],
    contexts: [
      {
        ...context,
        id: "a",
        field: "serviceType",
        label: "A",
        parents: {},
        options: options("red", "blue"),
      },
      {
        ...context,
        id: "b",
        field: "payorType",
        label: "B",
        parents: {},
        options: options("sun", "moon"),
      },
      ...["sun", "moon"].map((v) => ({
        ...context,
        id: v,
        field: "courtType" as const,
        label: "C",
        parents: { serviceType: "red", payorType: v },
        options: options("one", "two"),
      })),
    ],
    routes: [
      ["red", "sun", "one"],
      ["red", "sun", "two"],
      ["red", "moon", "one"],
      ["blue", "moon"],
    ].map(([a, b, c], i) => ({
      id: "route" + i,
      intent: "example",
      place: null,
      evidence: ["sample"],
      verified: true,
      selections: [
        { context: "a", option: a },
        { context: "b", option: b },
        ...(c ? [{ context: b, option: c }] : []),
      ],
    })),
  };
}

describe("synthetic paths", () => {
  it("partitions by balance, then dependency order and honours edits", () => {
    const d = parseCatalog(synthetic());
    const run = (answers: Record<string, string>) =>
      resolve("example", answers, d);
    expect(run({}).question?.key).toBe("payorType");
    expect(run({ payorType: "sun" }).question?.key).toBe("courtType");
    expect(run({ payorType: "sun", courtType: "one" })).toMatchObject({
      status: "resolved",
      steps: ["A → RED", "B → SUN", "C → ONE"],
      evidence: ["sample"],
    });
    expect(run({ payorType: "moon" }).question?.key).toBe("serviceType");
    expect(run({ payorType: "moon", courtType: "two" }).status).toBe(
      "conflict",
    );
    expect(run({ serviceType: "blue" }).steps).toEqual([
      "A → BLUE",
      "B → MOON",
    ]);
  });
  it("fuzzy hints need confirmation, including a single candidate", () => {
    const d = parseCatalog(synthetic());
    expect(resolve("exampel", {}, d)).toMatchObject({
      status: "ambiguous",
      slots: {},
      steps: [],
    });
    expect(resolve("exampel", { intent: "example" }, d).status).toBe(
      "needs_input",
    );
  });
  it("never assumes an absent place even with a unique route", () => {
    const d = synthetic();
    d.places = [{ id: "local", aliases: ["nearby"], label: "Local" }];
    d.routes = d.routes.slice(0, 1);
    d.routes[0].place = "local";
    expect(resolve("example", {}, parseCatalog(d)).status).toBe("coverage_gap");
    expect(resolve("example nearby", {}, parseCatalog(d)).status).toBe(
      "resolved",
    );
  });
  it("does not resolve a provisional route", () => {
    const d = synthetic();
    d.routes[3].verified = false;
    expect(
      resolve("example", { serviceType: "blue" }, parseCatalog(d)).status,
    ).toBe("coverage_gap");
  });
  it("produces stable bytes and leaves input unchanged across mixed punctuation", () => {
    const d = parseCatalog(synthetic());
    const before = JSON.stringify(d);
    const golden = JSON.stringify(resolve("example", {}, d));
    for (const s of ["!", "\n", "—", "/", ".", ",", " ", "?", "\t", "😀"]) {
      for (let i = 1; i <= 8; i++)
        expect(
          JSON.stringify(resolve(s.repeat(i) + "EXAMPLE" + s, {}, d)),
        ).toBe(golden);
    }
    expect(JSON.stringify(d)).toBe(before);
  });
  const corruptions: ((d: Catalog) => unknown)[] = [
    (d) => d.intents[0].aliases.push("EXAMPLE!"),
    (d) => d.contexts.push({ ...d.contexts[0], id: "new" }),
    (d) => d.contexts[0].options.push(d.contexts[0].options[0]),
    (d) => d.fields[0].dependsOn.push("courtType"),
    (d) => delete d.contexts[2].parents.serviceType,
    (d) => d.evidence.splice(0),
    (d) => d.routes[0].selections.reverse(),
    (d) => d.routes.push({ ...d.routes[0], id: "duplicate" }),
    (d) => (d.contexts[1].required = "unknown"),
    (d) => (d.contexts[1].options[0].enabled = false),
    (d) => (d.contexts[0].label = "₱123"),
    (d) => (d.contexts[1].complete = false),
  ];
  it.each(corruptions)("rejects malformed data %#", (change) => {
    const d = synthetic();
    change(d);
    expect(() => parseCatalog(d)).toThrow();
  });
});
