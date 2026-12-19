import { screens } from "./wizard";
import { z } from "zod";

export const normalise = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

const id = z
  .string()
  .regex(/^[a-zA-Z0-9_-]+$/)
  .refine((s) => !(s in Object.prototype));
const label = z
  .string()
  .trim()
  .min(1)
  .max(250)
  .regex(/^[^<>\n\r]+$/)
  .refine((s) => !/TODO|https?:|@|₱|\bPHP\s*\d|\d{7}/i.test(s));
const entity = z.strictObject({
  id,
  label,
  evidence: z.array(id).optional(),
  aliases: z.array(label).min(1),
});
const field = z.enum([
  "serviceType",
  "payorType",
  "courtLevel",
  "courtType",
  "judicialRegion",
  "province",
  "courtStation",
  "caseCategory",
  "caseType",
  "partyType",
  "basisOfFees",
  "withFeeExemption",
]);
const data = z.strictObject({
  version: label,
  evidence: z.array(
    z.strictObject({
      id,
      url: z
        .string()
        .regex(/^https:\/\/([a-z0-9-]+\.)*judiciary\.gov\.ph\/[\w./-]*$/),
      observedAt: z.union([z.iso.datetime(), z.iso.date()]),
      scope: label,
      kind: z.enum(["interface", "documentation"]),
    }),
  ),
  intents: z.array(entity),
  places: z.array(entity.extend({ area: id.optional() })),
  fields: z.array(z.strictObject({ id: field, dependsOn: z.array(field) })),
  contexts: z.array(
    z.strictObject({
      id,
      field,
      label,
      parents: z.record(id, id),
      evidence: id,
      complete: z.boolean(),
      confirmed: z.union([id, z.array(id).min(1)]).optional(),
      visible: z.boolean(),
      enabled: z.boolean(),
      required: z.enum(["yes", "no", "unknown"]),
      options: z.array(
        z.strictObject({
          id,
          label,
          visible: z.boolean(),
          enabled: z.boolean(),
        }),
      ),
    }),
  ),
  routes: z.array(
    z.strictObject({
      id,
      intent: id,
      place: id.nullable(),
      evidence: z.array(id).min(1),
      verified: z.boolean(),
      requirements: z.array(z.literal("Number of Pages")).length(1).optional(),
      wizard: z.literal(true).optional(),
      confirm: z.array(field).optional(),
      selections: z.array(z.strictObject({ context: id, option: id })).min(1),
    }),
  ),
  coverage: z.array(
    z.strictObject({
      intent: id,
      reason: label,
      level: z.enum(["L1", "L2", "L3", "L4"]).optional(),
      listed: z
        .strictObject({ context: id, option: id, place: id.optional() })
        .optional(),
      navigation: z
        .strictObject({
          prefix: id,
          caseType: id,
          requirements: z.array(label).min(1).optional(),
          source: id.optional(),
        })
        .optional(),
    }),
  ),
});
export type Catalog = z.infer<typeof data>;

const confirmed = (c: Catalog["contexts"][number]) =>
  c.confirmed === undefined ? [] : [c.confirmed].flat();
function unique(keys: string[]) {
  if (new Set(keys).size !== keys.length)
    throw Error("Duplicate: " + keys.join(", "));
}

export function parseCatalog(raw: unknown): Catalog {
  const d = data.parse(raw);
  for (const items of [
    d.intents,
    d.places,
    d.fields,
    d.evidence,
    d.contexts,
    d.routes,
  ]) {
    unique(items.map((item) => item.id));
  }
  for (const item of [...d.intents, ...d.places]) {
    if (item.evidence?.some((key) => !d.evidence.some((e) => e.id === key)))
      throw Error("Unknown source");
  }
  for (const p of d.places) {
    if (
      p.area &&
      (!p.evidence?.length || !d.places.some((a) => a.id === p.area && !a.area))
    )
      throw Error("Invalid geographic reference");
  }
  const aliases = [...d.intents, ...d.places].flatMap((item) =>
    item.aliases.map(normalise),
  );
  unique(aliases);
  if (aliases.includes("")) throw Error("Empty alias");
  unique(d.coverage.map((c) => c.intent));
  const validIntent = (key: string) => d.intents.some((i) => i.id === key);
  if (
    d.coverage.some((c) => !validIntent(c.intent)) ||
    d.coverage.length !== d.intents.length
  )
    throw Error("Incomplete coverage inventory");
  const seen = new Set<string>();
  for (const f of d.fields) {
    unique(f.dependsOn);
    if (!f.dependsOn.every((k) => seen.has(k)))
      throw Error("Missing, cyclic or unordered dependency");
    seen.add(f.id);
  }
  const live = (key: string) =>
    d.evidence.some((e) => e.id === key && e.kind === "interface");
  const signature = (values: Record<string, string>) =>
    JSON.stringify(Object.entries(values).sort());
  unique(d.contexts.map((c) => c.field + signature(c.parents)));
  for (const c of d.contexts) {
    const f = d.fields.find((x) => x.id === c.field);
    if (
      !f ||
      !live(c.evidence) ||
      f.dependsOn.length !== Object.keys(c.parents).length ||
      !f.dependsOn.every((k) =>
        d.contexts.some(
          (p) =>
            p.field === k &&
            Object.entries(p.parents).every(
              ([name, value]) => c.parents[name] === value,
            ) &&
            p.options.some((o) => o.id === c.parents[k]),
        ),
      )
    )
      throw Error("Invalid context " + c.id);
    unique(confirmed(c));
    if (confirmed(c).some((key) => !c.options.some((o) => o.id === key)))
      throw Error("Unknown observed option");
    unique(c.options.map((o) => o.id));
    unique(c.options.map((o) => o.label));
  }
  const predicates: string[] = [];
  for (const r of d.routes) {
    if (
      !validIntent(r.intent) ||
      (r.place !== null && !d.places.some((p) => p.id === r.place)) ||
      !r.evidence.every(live)
    )
      throw Error("Broken route reference");
    const values: Record<string, string> = {};
    for (const s of r.selections) {
      const c = d.contexts.find((x) => x.id === s.context);
      const o = c?.options.find((x) => x.id === s.option);
      if (
        !c ||
        !o ||
        c.field in values ||
        !Object.entries(c.parents).every(([k, v]) => values[k] === v)
      )
        throw Error("Unreachable selection in " + r.id);
      if (
        r.verified &&
        ((r.wizard
          ? !confirmed(c).includes(o.id)
          : !c.complete || c.required === "unknown") ||
          !c.visible ||
          !c.enabled ||
          !o.enabled ||
          !o.visible)
      )
        throw Error("Unverified selection in " + r.id);
      values[c.field] = o.id;
    }
    if (r.wizard) {
      if (r.requirements && values.withFeeExemption !== "no")
        throw Error("Unsupported requirement condition");
      if (
        r.verified &&
        d.coverage.find((row) => row.intent === r.intent)?.level !== "L4"
      )
        throw Error("Missing summary evidence");
      const order = screens.flatMap((screen) => screen.fields);
      if (
        !r.place ||
        order.join() !== Object.keys(values).join() ||
        r.confirm?.join() !== "payorType,withFeeExemption"
      )
        throw Error("Incomplete wizard route");
    } else if (r.confirm) throw Error("Unexpected wizard conditions");
    predicates.push(JSON.stringify([r.intent, r.place, signature(values)]));
  }
  unique(predicates);
  for (const row of d.coverage) {
    const { level, listed, navigation } = row;
    if (
      (level === "L1") !== !!listed ||
      (level === "L2" || level === "L3") !== !!navigation
    )
      throw Error("Missing coverage binding");
    if (listed?.place && !d.places.some((p) => p.id === listed.place))
      throw Error("Unknown catalogue location");
    if (
      listed &&
      !d.contexts.some(
        (c) =>
          c.id === listed.context &&
          c.options.some((o) => o.id === listed.option),
      )
    )
      throw Error("Unknown catalogue option");
    if (
      level === "L4" &&
      !d.routes.some((r) => r.verified && r.wizard && r.intent === row.intent)
    )
      throw Error("Missing complete route");
    if (navigation) {
      const prefix = d.routes.find(
        (r) => r.id === navigation.prefix && r.wizard && r.verified,
      );
      const cases = d.contexts.find(
        (c) =>
          c.field === "caseType" &&
          prefix?.selections.some((s) => s.context === c.id),
      );
      const target = cases?.options.find(
        (o) => o.id === navigation.caseType && o.visible && o.enabled,
      );
      if (
        !target ||
        target.label !== d.intents.find((i) => i.id === row.intent)?.label
      )
        throw Error("Invalid partial path");
      if (
        level === "L3"
          ? !navigation.requirements ||
            !d.evidence.some((e) => e.id === navigation.source)
          : navigation.requirements || navigation.source
      )
        throw Error("Invalid requirements evidence");
    }
  }
  return d;
}

export function coverageReport(d: Catalog) {
  return {
    observedContexts: d.contexts.length,
    enumeratedContexts: d.contexts.filter((c) => c.complete).length,
    verifiedRoutes: d.routes.filter((r) => r.verified).length,
    totalPossibleContexts: null,
    levels: Object.fromEntries(
      ["L1", "L2", "L3", "L4"].map((level) => [
        level,
        d.coverage.filter((r) => r.level === level).length,
      ]),
    ),
    inventory: d.coverage,
  };
}
