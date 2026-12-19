import { screens } from "./wizard";
import { normalise, type Catalog } from "./model";

type Choice = { id: string; label: string };
type Question = { key: string; label: string; options: Choice[] };
type Status =
  | "no_match"
  | "conflict"
  | "ambiguous"
  | "needs_input"
  | "resolved"
  | "coverage_gap";
type Slot = { value: string; source: "query" | "answer" | "route" };
const choice = ({ id, label }: Choice) => ({ id, label });

// Edit distance is bounded by the query and alias limits. Rank suggestions only.
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (const char of a) {
    const next = [row[0] + 1];
    for (let i = 0; i < b.length; i++)
      next.push(
        Math.min(next[i] + 1, row[i + 1] + 1, row[i] + Number(char !== b[i])),
      );
    row = next;
  }
  return row[b.length];
}

export function resolve(
  query: string,
  answers: Record<string, string>,
  d: Catalog,
) {
  const tokens = normalise(query.slice(0, 500)).split(" ");
  const slots: Record<string, Slot> = {};
  const lexicon = [
    ...d.intents.map((item) => ({ item, key: "intent" })),
    ...d.places.map((item) => ({ item, key: "place" })),
  ]
    .flatMap(({ item, key }) =>
      item.aliases.map((alias) => ({
        key,
        id: item.id,
        words: normalise(alias).split(" "),
      })),
    )
    .sort((a, b) => b.words.length - a.words.length);
  const hits = new Map<string, Set<string>>();
  for (let i = 0; i < tokens.length; i++) {
    const match = lexicon.find((a) =>
      a.words.every((word, j) => tokens[i + j] === word),
    );
    if (!match) continue;
    if (!hits.has(match.key)) hits.set(match.key, new Set());
    hits.get(match.key)?.add(match.id);
    i += match.words.length - 1;
  }
  const intents = hits.get("intent") ?? new Set<string>();
  // The ordinary fee must not absorb a request for an archived search.
  if (
    intents.has("certifying") &&
    /\b(archived?|search)\b/.test(tokens.join(" ")) &&
    d.intents.some((i) => i.id === "certifying-search")
  ) {
    if (
      !/\b(no|without|not)\b.{0,20}\b(archived?|search)\b/.test(
        tokens.join(" "),
      )
    )
      intents.delete("certifying");
    intents.add("certifying-search");
  }
  if (
    intents.has("certifying") &&
    !/\bcertifying copies of document fee\b/.test(tokens.join(" ")) &&
    d.intents.some((i) => i.id === "certifying-search")
  )
    intents.add("certifying-search");
  const places = hits.get("place") ?? new Set<string>();
  let candidates = d.intents.filter((x) => intents.has(x.id)).map(choice);
  let routeIds: string[] = [];
  const steps: string[] = [];
  const evidence = new Set<string>();
  let level: Catalog["coverage"][number]["level"];
  const preview: string[] = [];
  const requirements: string[] = [];
  const result = (status: Status, question: Question | null = null) => ({
    version: d.version,
    level,
    preview,
    requirements,
    status,
    slots,
    candidates,
    routeIds,
    question,
    steps,
    evidence: [...evidence],
  });
  for (const p of d.places) {
    if (p.area && places.has(p.id)) places.delete(p.area);
  }
  if (places.size > 1) return result("conflict");
  for (const place of places) {
    slots.place = { value: place, source: "query" };
    d.places
      .find((p) => p.id === place)
      ?.evidence?.forEach((e) => evidence.add(e));
  }
  const fuzzy = !candidates.length;
  if (fuzzy) {
    const phrase = tokens.join(" ");
    candidates = d.intents
      .map((item) => ({
        item,
        score: Math.min(
          ...item.aliases
            .map(normalise)
            .filter(
              (a) => a.length >= 5 && Math.abs(a.length - phrase.length) <= 2,
            )
            .map((a) => distance(a, phrase)),
        ),
      }))
      .filter((x) => x.score <= Math.min(2, Math.floor(phrase.length / 3)))
      .sort((a, b) => a.score - b.score || (a.item.id < b.item.id ? -1 : 1))
      .map((x) => choice(x.item));
  }
  if (!candidates.length) return result("no_match");
  if (
    candidates.length === 2 &&
    candidates.every((c) =>
      ["certifying", "certifying-search"].includes(c.id),
    ) &&
    !answers.intent
  )
    return result("ambiguous", {
      key: "intent",
      label: "Does the request include a search for an archived record?",
      options: [
        { id: "certifying", label: "No, copies only" },
        { id: "certifying-search", label: "Yes, include the search" },
      ],
    });
  const clarify = fuzzy || candidates.length > 1;
  if (clarify && !answers.intent)
    return result("ambiguous", {
      key: "intent",
      label: "Which transaction do you mean?",
      options: candidates,
    });
  const intent = answers.intent ?? candidates[0].id;
  if (!candidates.some((c) => c.id === intent)) return result("conflict");
  slots.intent = { value: intent, source: answers.intent ? "answer" : "query" };
  d.intents
    .find((i) => i.id === intent)
    ?.evidence?.forEach((e) => evidence.add(e));
  const coverage = d.coverage.find((c) => c.intent === intent)!;
  if (coverage.listed) {
    const observedPlace = coverage.listed.place;
    if (observedPlace && slots.place && slots.place.value !== observedPlace)
      return result("coverage_gap");
    const context = d.contexts.find((c) => c.id === coverage.listed!.context)!;
    evidence.add(context.evidence);
    level = coverage.level;
    preview.push(
      context.label.replace(/\*$/, "") +
        " → " +
        context.options.find((o) => o.id === coverage.listed!.option)!.label,
    );
    return result("coverage_gap");
  }
  if (coverage.navigation) {
    const nav = coverage.navigation;
    const prefix = d.routes.find((r) => r.id === nav.prefix)!;
    if (
      slots.place?.value !== prefix.place ||
      (answers.payorType &&
        answers.payorType !== prefix.selections[1].option) ||
      tokens.includes("juridical")
    )
      return result("coverage_gap");
    level = coverage.level;
    for (const selection of prefix.selections) {
      const c = d.contexts.find((c) => c.id === selection.context)!;
      const option = c.options.find(
        (o) =>
          o.id === (c.field === "caseType" ? nav.caseType : selection.option),
      )!;
      preview.push(c.label.replace(/\*$/, "") + " → " + option.label);
      evidence.add(c.evidence);
      if (c.field === "caseType") break;
    }
    if (nav.source) evidence.add(nav.source);
    requirements.push(...(nav.requirements ?? []));
    return result("coverage_gap");
  }
  let viable = d.routes
    .filter(
      (r) =>
        r.intent === intent &&
        (!slots.place ||
          r.place === slots.place.value ||
          d.places.some(
            (p) => p.id === r.place && p.area === slots.place.value,
          )),
    )
    .map((route) => ({
      route,
      list: route.selections.map((s) => {
        const context = d.contexts.find((c) => c.id === s.context)!;
        const option = context.options.find((o) => o.id === s.option)!;
        return { context, option };
      }),
    }));
  if (!viable.length) return result("coverage_gap");
  if (answers.place === "elsewhere") return result("coverage_gap");
  const selections: Record<string, string> = { ...answers };
  if (viable.every((x) => x.route.wizard)) {
    const phrase = tokens.join(" ");
    const payors = phrase.match(/\b(individual|juridical)\b/g) ?? [];
    const exemptions =
      phrase.match(
        /\b(?:without (?:a )?fee exemption|no fee exemption|with (?:a )?fee exemption|claiming (?:a )?fee exemption)\b/g,
      ) ?? [];
    const signals: Record<string, string[]> = {
      payorType: payors,
      withFeeExemption: exemptions.map((x) =>
        /^(without|no)/.test(x) ? "no" : "yes",
      ),
    };
    for (const [key, labels] of Object.entries(signals)) {
      if (!labels.length) continue;
      if (new Set(labels).size > 1 || /\b(?:not|never|except)\b/.test(phrase))
        return result("conflict");
      const matches = viable.flatMap((v) =>
        v.list
          .filter((s) => s.context.field === key)
          .flatMap((s) =>
            s.context.options.filter((o) => normalise(o.label) === labels[0]),
          ),
      );
      if (!matches.length || matches.some((o) => o.id !== matches[0].id))
        return result("coverage_gap");
      if (answers[key] && answers[key] !== matches[0].id)
        return result("conflict");
      selections[key] = matches[0].id;
    }
  }
  for (const [key, value] of Object.entries(selections)) {
    if (key === "intent") continue;
    const knownAlternative = viable.some(
      (v) =>
        v.route.confirm?.some((f) => f === key) &&
        v.list.some(
          (s) =>
            s.context.field === key &&
            s.context.options.some((o) => o.id === value),
        ),
    );
    viable = viable.filter(({ list, route }) =>
      key === "place"
        ? route.place === value
        : list.some(
            ({ context, option }) =>
              context.field === key && option.id === value,
          ),
    );
    if (!viable.length)
      return result(knownAlternative ? "coverage_gap" : "conflict");
    slots[key] = { value, source: answers[key] ? "answer" : "query" };
  }
  routeIds = viable.map((x) => x.route.id);
  for (const { route, list } of viable) {
    route.evidence.forEach((e) => evidence.add(e));
    list.forEach((s) => evidence.add(s.context.evidence));
  }
  if (viable.some((x) => !x.route.verified)) return result("coverage_gap");
  // A sole observed path still depends on user circumstances. An unobserved
  // alternative is a coverage gap, not an invalid JEPS choice.
  if (viable.length === 1 && viable[0].route.wizard) {
    const { route, list } = viable[0];
    if (
      Object.keys(answers).some(
        (k) => !["intent", "place", ...route.confirm!].includes(k),
      )
    )
      return result("conflict");
    if (slots.place?.value !== route.place && !answers.place) {
      const place = d.places.find((p) => p.id === route.place)!;
      return result("needs_input", {
        key: "place",
        label: "Which location do you need?",
        options: [choice(place), { id: "elsewhere", label: "Somewhere else" }],
      });
    }

    for (const key of route.confirm!) {
      const { context } = list.find((s) => s.context.field === key)!;
      const options = context.options
        .filter((o) => o.visible && o.enabled)
        .map(choice);
      if (!slots[key]) {
        return result("needs_input", {
          key,
          label:
            key === "payorType"
              ? "Which payor type applies?"
              : "Are you claiming a fee exemption?",
          options,
        });
      }
    }
  }
  const questions: { question: Question; score: number }[] = [];
  function partition(key: string, label: string, values: Choice[]) {
    const counts = new Map<string, number>();
    for (const v of values) counts.set(v.id, (counts.get(v.id) ?? 0) + 1);
    if (counts.size < 2) return;
    const options = [...new Map(values.map((v) => [v.id, choice(v)])).values()];
    questions.push({
      question: { key, label, options },
      score: [...counts.values()].reduce((n, c) => n + c * c, 0),
    });
  }
  if (
    viable.some((x) => x.route.place !== slots.place?.value) &&
    viable.every((x) => x.route.place !== null)
  )
    partition(
      "place",
      "Which location?",
      viable.map((x) => d.places.find((p) => p.id === x.route.place)!),
    );
  for (const f of d.fields) {
    // Compare values only within one contextual option set.
    const rows = viable.flatMap((x) =>
      x.list.filter((s) => s.context.field === f.id),
    );
    const c = rows[0]?.context;
    if (
      c &&
      rows.length === viable.length &&
      rows.every((row) => row.context === c)
    )
      partition(
        f.id,
        c.label,
        rows.map((row) => row.option),
      );
  }
  questions.sort((a, b) => a.score - b.score);
  if (questions.length) return result("needs_input", questions[0].question);
  if (
    viable.length !== 1 ||
    (viable[0].route.place && viable[0].route.place !== slots.place?.value)
  )
    return result("coverage_gap");
  for (const { context, option } of viable[0].list) {
    slots[context.field] ??= { value: option.id, source: "route" };
    if (!viable[0].route.wizard)
      steps.push(context.label + " → " + option.label);
  }
  if (viable[0].route.wizard) {
    level = coverage.level;
    requirements.push(...(viable[0].route.requirements ?? []));
    for (const screen of screens) {
      const lines = viable[0].list
        .filter((s) => screen.fields.includes(s.context.field))
        .map(
          ({ context, option }) =>
            context.label.replace(/\*$/, "") + " → " + option.label,
        );
      if (screen.fields.includes("withFeeExemption")) {
        for (const field of requirements)
          lines.push("Enter " + field + " on JEPS (required).");
      }
      steps.push([screen.title, ...lines, screen.instruction].join("\n"));
    }
  }
  return result("resolved");
}
