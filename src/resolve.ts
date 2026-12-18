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
  const places = hits.get("place") ?? new Set<string>();
  let candidates = d.intents.filter((x) => intents.has(x.id)).map(choice);
  let routeIds: string[] = [];
  const steps: string[] = [];
  const evidence = new Set<string>();
  const result = (status: Status, question: Question | null = null) => ({
    version: d.version,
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
  for (const [key, value] of Object.entries(answers)) {
    if (key === "intent") continue;
    viable = viable.filter(({ list, route }) =>
      key === "place"
        ? route.place === value
        : list.some(
            ({ context, option }) =>
              context.field === key && option.id === value,
          ),
    );
    if (!viable.length) return result("conflict");
    slots[key] = { value, source: "answer" };
  }
  routeIds = viable.map((x) => x.route.id);
  for (const { route, list } of viable) {
    route.evidence.forEach((e) => evidence.add(e));
    list.forEach((s) => evidence.add(s.context.evidence));
  }
  if (viable.some((x) => !x.route.verified)) return result("coverage_gap");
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
    steps.push(context.label + " → " + option.label);
  }
  return result("resolved");
}
