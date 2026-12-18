# JEPS EZ Navigator

Independent static navigation guide for the Philippine Judiciary Electronic Payment Solution. No transaction submission, fee calculation or legal advice.

**Two verified routes through Summary.** Try “notarial register book in Mandaue” or “certified copies in Mandaue”, then choose Individual and No for fee exemption if those answers apply. The guide maps the seven screens of the [official calculator](https://epayment.judiciary.gov.ph/AssessmentCalculator) through review of the total. Stop before Confirm. Amounts and private details stay on JEPS.

The routes cover Notary Book Costs and ordinary document certification at the Mandaue City Office of the Clerk of Court. For ordinary certification, Number of Pages is required on JEPS after No. The amount symbol ₱XX.XX is a placeholder only. Archived-record search, the separately listed NCR and non-NCR books, other locations, juridical payors and exemption claims have no verified route here. See [discovery batches](docs/discovery.md) and the [register](data/observations/mandaue.json) and [certification](data/observations/certification.json) traces.

## Research without new transactions

Use [existing dropdown observations](docs/capture.md) and [offline public script inspection](docs/bundles.md). Never use fictitious identities or advance the portal for research. Search and tests run locally. L1 shows a listed option, L2 shows the path to an option, L3 adds supported requirements and L4 covers a full trace to Summary. Only L4 can display the seven-screen guide.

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

The pure function `resolve(query, answers, dataset)` returns status, intent candidates, compatible route IDs, sourced slots, one question or null, ordered steps, evidence level, partial preview, requirements, evidence IDs and dataset version. Only `resolved` yields instructions. Other outcomes are `needs_input`, `ambiguous`, `no_match`, `conflict` and `coverage_gap`. Answers are option IDs keyed by question. Start fresh on search. Back removes the last answer.

## Licence proposal

MIT for original code, subject to owner approval. No licence has been adopted. Review research provenance and third-party reuse separately before distribution.
