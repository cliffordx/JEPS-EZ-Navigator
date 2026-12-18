# HANDOFF: jeps-navigator (for Codex)

Read this first, then `README.md` and `data/flow.v0.json`. This file tells you what is done, what is not, which actions you may take, and where to stop.

## 1. Goal

Build a deterministic, client-side guide for the JEPS Assessment Calculator (https://epayment.judiciary.gov.ph/AssessmentCalculator). A user types a short query such as "notarial register book in Mandaue". The app returns:
- a status: `needs_input`, `resolved`, `ambiguous`, or `no_match`;
- the follow-up questions still open, in order;
- an ordered step path, rendered as a Mermaid flowchart.

The app is a guide only. It must never submit the live form, store personal or payment data, store or compute fee amounts, or give legal advice on what is owed.

## 2. Current state (what exists)

| File | Status | Notes |
|---|---|---|
| `README.md` | Done (draft) | Research, option comparison, architecture, resolver contract, risks |
| `data/flow.v0.json` | Draft | Step graph, enums, aliases, one worked example. Option lists are `TODO harvest` |
| `docs/macro-flow.mmd` | Done | Nine-step macro flow; verified vs unverified nodes shaded |
| `docs/example-notarial-mandaue.mmd` | Done (illustrative) | Expected resolver output for the example query |
| `tools/harvest-dropdowns.js` | Done | Read-only console snippet the owner runs; no clicks or submissions |

Verified facts (read-only, from the live site and its public bundles):
- Dashboard fee categories: File Case, Supplemental Pleadings, and Answers; Applications, Motions, or Requests; Other Services.
- Step 1: Service Type (3 values), Payor Type (Individual, Juridical).
- Step 2 cascade: Court Level > Court Type > Judicial Region > Province > Court Station/Office. Server actions named in the bundle: GetCourtLevels, GetCourtsByCourtLevel, GetJudicialRegionsByCourt, GetCodeProvincesByJudicialRegionId, GetCourtOfficesByCourt.
- Step 3: Case Category, Case Type, Case No/Roll/MCLE/Applicant ID, Case Title.
- Step 4: Party Type, names, phone, company represented, number of respondents.
- Step 5: Basis of Fees, With Fee Exemption, conditional required fields.
- Step 7: OTP, captcha, confirm popups. Step 9: Cheque, Online Banking (Cash and LBP also bundled).

Not verified: all dependent option lists; which service type carries the notarial register book; the mapping of the wizard counter (1/7) to the nine bundle blocks; anything after Step 1 in the live flow.

## 3. Access and harvest rules (binding)

The owner has a logged-in JEPS account and has permitted reading dropdown options. Apply these rules strictly.

Allowed:
- Read the visible options of dropdowns on the Assessment Calculator, for each service type and court level, by the owner's own hand or by the owner running `tools/harvest-dropdowns.js` in their browser console.
- Read public script bundles (`/scripts/*.js`) for names and structure.
- Write CSV and JSON files locally from what the owner exported.

Not allowed, without the owner's explicit yes in the conversation for that specific step:
- Clicking Next, Submit, Save, Confirm, Pay, or any control that creates server state.
- Entering or changing any value that is not a dropdown option read for harvest. In particular, never enter an email address, phone number, name, case number, OTP, or captcha answer.
- Calling server actions (`GetCourtLevels` etc.) directly with scripted requests. The owner may consent to this later, with rate limits and a read-only review first.
- Storing session cookies, tokens, account details, or any personal data in the repo.
- Automating the form end to end.

Stop-and-ask triggers: any email field, OTP, captcha, consent or confirm popup, login prompt, or a dialog that says the session will be lost. Stop, report the step, and ask the owner. Do not proceed on your own inference that it is harmless.

## 4. Tasks (in order)

1. **Scaffold.** Create the TypeScript project: Vite or plain tsc, Vitest, Zod, Mermaid. No backend. Keep `data/` as JSON loaded at build time.
2. **Schema.** Define Zod schemas for `flow.json` (steps, enums, slots with `dependsOn`, aliases with `implies`). Fail the build on invalid data.
3. **Harvest pipeline.** Define `data/options/*.csv` format: `service_type, court_level, parent_field, parent_value, field, option_value, option_label, observed_on`. Write a validator and a CSV-to-JSON converter. Seed it with the empty template; the owner fills the rows.
4. **Normalise and alias match.** Lowercase, strip punctuation, collapse whitespace, longest-alias-first match. Unit-test with the fixtures in section 6.
5. **Resolver.** Pure function `resolve(query, dataset) -> ResolveResult` (contract in `README.md` section 3). No I/O, no randomness, no time-dependent logic. Same input and dataset must produce byte-identical output.
6. **Mermaid renderer.** Build the diagram from the path. Unknown or unverified nodes must be drawn as question nodes, not as facts.
7. **Minimal UI.** Search box, status badge, question list (answerable with one click each), the Mermaid diagram, and a visible banner: "Last checked: <lastVerified>. The official site may have changed. This is a guide, not legal advice or a fee calculation."
8. **Tests.** Golden tests for each fixture in section 6. Add a test that the resolver never returns a fee amount or a personal-data field.
9. **Docs.** Update `README.md` with the final resolver contract and a short "how to harvest" section. Do not change the research sections without noting why.

## 5. Acceptance criteria

- `npm test` passes with no network access.
- Each golden fixture returns the expected status, slots, and question order.
- Changing an alias or option in the dataset changes the output, and only that output.
- The UI never renders a field the dataset does not list, and never renders a value marked `TODO`.
- No file in the repo contains a cookie, token, email, phone number, case number, account identifier, or payment detail.
- Each dependent option list records `observed_on` and the parent value it was read under.

## 6. Fixtures (seed)

| Query | Expected status | Expected key output |
|---|---|---|
| `notarial register book in Mandaue` | `needs_input` | Province Cebu and Region VII implied; questions include service type, RTC branch, payor type, fee exemption |
| `rtc branch mandaue` | `needs_input` | Court level RTC; question for branch; province Cebu |
| `file a civil case` | `needs_input` | Service type File Case; questions for court and case details |
| `asdf qwerty` | `no_match` | Lists known steps; no path |
| `motion for postponement in Cebu` | `needs_input` | Service type Applications; question for court level and branch |

## 7. Decisions still open (ask the owner; do not guess)

1. Which service type carries the notarial register book (File Case, Applications/Motions, or Other Services). Until confirmed, keep it as an alias with `status: unverified`.
2. Whether the first build should be the web app or a CLI for resolver testing.
3. Whether automated harvesting via server actions is acceptable (default: no, manual or console-assisted only).
4. Full basis-of-fees list per service type, or only the entries the owner uses.

## 8. Things to avoid

- Hardcoding fee amounts or branch counts from memory.
- Adding a language model to the resolution path. If the owner asks for free-text extraction later, the model may only propose slots, which the resolver validates against the closed vocabulary.
- Expanding scope into a full JEPS client, payment helper, or case tracker.
- Inventing court names, branch numbers, or fee bases to fill gaps. Use `TODO`.

## 9. Owner

Clifford, a Philippine lawyer and the developer of Case Digestor. Prefers direct, evidence-based reporting. Distinguish verified, observed, inferred, and unverified claims in every doc you write. Use British English.
