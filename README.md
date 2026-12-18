# JEPS EZ Navigator

Independent static navigation guide for the Philippine Judiciary Electronic Payment Solution. No transaction submission, fee calculation or legal advice.

**One verified route through Summary.** Try “notarial register book in Mandaue”, then choose Individual and No for fee exemption if those answers apply. The guide maps the seven screens of the [official calculator](https://epayment.judiciary.gov.ph/AssessmentCalculator) through review of the total. Stop before Confirm. Amounts and private details stay on JEPS.

The route applies to Notary Book Costs at the Mandaue City Office of the Clerk of Court. The separately listed NCR and non-NCR books, other locations, juridical payors and exemption claims have no verified route here. See [discovery batches](docs/discovery.md) and the [seven-screen observation](data/observations/mandaue.json).

## Local use

Use Node 24 and npm. Run `npm ci --ignore-scripts` then `npm run dev`. Local browser tests use installed Google Chrome. CI installs Playwright Chromium.

```sh
npm run lint
npm run scan
npm run build
npm run e2e
```

Build runs strict typechecking and the offline Vitest suite (also available via `npm test`) before creating a relative-path static site in dist. Browser tests use loopback and intercepted synthetic pages. The scan checks tracked files for common patterns. Manual review remains necessary.

## Evidence and coverage

- [Proposed handoff](HANDOFF.md) and [preliminary research](docs/research/haiku-v0/README.md)
- [Evidence matrix and coverage report](docs/evidence.md) and [sanitised screen record](data/observations/request.json)
- [Versioned coverage manifest and catalogue](data/catalog.json) and [resolver rules](docs/model.md)
- [Owner-assisted capture procedure](docs/capture.md) and [architecture decision](docs/architecture.md)

The pure function `resolve(query, answers, dataset)` returns status, intent candidates, compatible route IDs, sourced slots, one question or null, ordered steps, evidence IDs and dataset version. Only `resolved` yields instructions. Other outcomes are `needs_input`, `ambiguous`, `no_match`, `conflict` and `coverage_gap`. Answers are option IDs keyed by question. Start fresh on search. Back removes the last answer.

## Licence proposal

MIT for original code, subject to owner approval. No licence has been adopted. Review research provenance and third-party reuse separately before distribution.
