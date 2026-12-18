# jeps-navigator: deterministic guide for JEPS payments

Status: research and logic-tree draft (v0.1). No application code yet.
Scope: a static, client-side guide that turns a short query such as "notarial register book in Mandaue" into an ordered path through the JEPS Assessment Calculator, asking follow-up questions where the query is incomplete.

## 1. What I verified and what I did not

Verified (read-only, in your open tab):
- The Dashboard offers three fee categories: File Case, Supplemental Pleadings, and Answers; Applications, Motions, or Requests; and Other Services.
- The Assessment Calculator has a 9-block flow in the bundles (Step1 to Step9) and a visible counter of 1/7.
- Step 1 dropdowns: Service Type (3 values) and Payor Type (Individual, Juridical).
- Step 2 cascade, from the bundle: Court Level, then Court Type, Judicial Region, Province, and Court Station/Office. The server actions are GetCourtLevels, GetCourtsByCourtLevel, GetJudicialRegionsByCourt, GetCodeProvincesByJudicialRegionId, and GetCourtOfficesByCourt.
- Step 3 fields: Case Category, Case Type, Case No/Roll/MCLE/Applicant ID, and Case Title.
- Step 4 fields: Party Type, names, phone, company represented, and number of respondents.
- Step 5: Basis of Fees and With Fee Exemption, with conditional required fields.
- Step 7 includes OTP, captcha, and confirm popups. Step 9 offers Cheque or Online Banking, with Cash and LBP bundled as well.

Not verified (must be harvested or confirmed by you):
- Option lists for every dependent dropdown (court level, court type, region, province, station, case category and type, basis of fees). These come from the server, so they are not in the bundles.
- Which service type carries the notarial register book. Your recollection is "assessment calculator, then region, then RTC, then type of fees, then notarial register", which does not settle the category. I have left it as a question in the logic tree.
- The mapping of the 1/7 counter to the nine bundled blocks.
- Fee amounts. The app must never store or compute them. The fee schedule changes and the official calculator is the source of truth.

I did not submit anything, advance past Step 1, or enter any personal or payment data. I only read the page text, the DOM, and the public script bundles.

## 2. Options considered

| Approach | Deterministic | Handles "notarial register in Mandaue" | Maintenance | Verdict |
|---|---|---|---|---|
| LLM answers from the page or memory | No | Fluent, but can invent court branches or steps | Low effort, high risk | Reject for the core path |
| Fuzzy search over a list of steps | Yes | Finds the notarial step but not the sequence or missing slots | Low | Useful only for the search box, not for the path |
| Hard-coded if/else wizard | Yes | Works, but each new query is code | High | Reject |
| Live automation of the JEPS form | Partly | Can read real options, but OutSystems IDs change and the flow creates server state | High, fragile | Reject for v1 |
| Finite-state graph plus alias table plus slot resolver | Yes | Asks exactly the questions still open | Medium, data-driven | Recommended |

Recommendation: a data-driven graph of wizard steps, a closed alias table that maps words to slots, and a pure resolver function. A language model may be added later to extract slots from free text. Its output must be validated against the closed vocabulary, and the resolver stays unchanged. That keeps the decision reproducible.

## 3. Architecture

    query ──► normalise ──► alias match ──► slot store ──► resolver ──► { status, questions | path, mermaid }
                                │                               ▲
                                └─ implied slots (Mandaue → Cebu → Region VII)
                                                                │
                                        flow.json (steps, enums, harvested option lists)

- Pure TypeScript, no backend. Deploys as a static site, for example on GitHub Pages.
- Schema validation with Zod at load time. A bad dataset fails the build, not the user.
- Diagrams rendered with Mermaid from the resolver output.
- Tests with Vitest, the runner already used in Case Digestor. Golden tests map query fixtures to expected status and path.
- Each step carries `verifiedFrom` and `lastVerified`. The UI shows "last checked on DATE; the official site may have changed".

### Resolver contract

    type Status = "needs_input" | "resolved" | "ambiguous" | "no_match";

    interface ResolveResult {
      status: Status;
      slots: Record<string, string>;      // filled slots, by id
      questions: Question[];              // in askOrder, when needs_input or ambiguous
      path: StepRef[];                    // ordered steps, when resolved or partly resolved
      mermaid: string;                    // diagram source, with unknown nodes drawn as questions
    }

Rules, in order:
1. Normalise: lowercase, strip punctuation, collapse whitespace.
2. Match the longest alias first, so "notarial register book" beats "notarial".
3. Apply implied slots.
4. Validate each slot against its enum or harvested list.
5. Walk the steps and collect unfilled required slots.
6. Emit the status, the questions, and the diagram.

The same input with the same dataset always returns the same output. The tests enforce this.

## 4. The logic tree (summary)

The form order is fixed by the site. The resolver asks in the order the user thinks, but only for slots the target needs:

1. Service type (S1). Determines which fee bases exist, so it gates the basis question.
2. Payor type (S1).
3. Court level, then court type, judicial region, province, and station (S2). Region and province can be implied by a place name.
4. Case details (S3). Only if the service type requires them.
5. Party details (S4).
6. Basis of fees and fee exemption (S5). Options depend on service type and case type.
7. Server-side assessment and summary (S6 to S8). Not user input.
8. Payment mode (S9). Optional for a navigation guide.

For the query "notarial register book in Mandaue", the expected result is `needs_input`. The resolver fills basis (tentatively), province Cebu, and region VII, then asks: service type; confirm RTC; which RTC branch in Mandaue; payor type; fee exemption. The diagram is in `docs/example-notarial-mandaue.mmd`.

## 5. Harvesting the option lists

The dropdowns are visible to any user, so the cleanest source is a manual or semi-manual export, not automated scraping of server actions:

- Walk each dependent dropdown once for each service type and court level.
- Record the option value, the label, and the parent value in a CSV, one row per option.
- Convert the CSVs to `data/options/*.json` with a small script, and validate them with Zod.

Automated harvesting would call the site's server actions directly. Before doing that I would want your confirmation that it fits JEPS terms and load expectations, and I would keep it read-only and rate-limited.

## 6. Risks

- Data drift: court branches, categories, and fee bases change. Hence `lastVerified` and a visible disclaimer.
- Misleading shortcuts: an implied region or court could be wrong for an edge case, such as a station outside the city. Implied slots must be shown to the user and be overridable.
- Scope creep: the app should not compute fees, store payment details, or touch the live form. Its output is a guide.
- Legal caution: nothing here is legal advice on what is owed. Fee classification remains the clerk's or the calculator's determination.

## 7. Open questions for you

1. Which service type carries the notarial register book in your experience: File Case, Applications/Motions, or Other Services?
2. Do you have an RTC branch list for Mandaue, or should I draft the harvest CSV template for you to fill from the dropdown?
3. Should the first version be a plain web app, or do you want a CLI first to test the resolver?
4. For the 'Basis of fees' step, do you want the full list per service type, or only the entries you use?

## 8. Next steps (proposed, not started)

1. You confirm the open questions above.
2. Build the option-list CSV template and fill the notarial, RTC, and Mandaue entries first, as a vertical slice.
3. Implement the resolver and its golden tests in TypeScript.
4. Add a minimal UI: a search box, the resolver output, and the Mermaid diagram.
5. Create the GitHub repository and add the disclaimer and the `lastVerified` banner.

## Files in this draft

- `data/flow.v0.json`: step graph, enums, aliases, and the worked example.
- `docs/macro-flow.mmd`: the nine-step macro flow, with verified and unverified nodes marked.
- `docs/example-notarial-mandaue.mmd`: the resolver output for the example query.
