# JEN-01 public documentation evidence matrix

Checked 2026-12-18 UTC. Times record retrieval attempts, including indexed excerpts, and do not date the underlying guidance. The live calculator controls navigation. This review supplies no legal opinion or current fee schedule.

| UTC | Source and scope | Independent finding | Limit on use |
| --- | --- | --- | --- |
| 04:49 | [Supreme Court FAQ](https://sc.judiciary.gov.ph/faq/), Notarial Book/Notarial Register | The Court describes purchasing a register through the Office of the Court Administrator Property Division in Manila. | Supports the transaction vocabulary. Does not identify a Mandaue payment route or rule out other channels. |
| 04:49–04:50 | Supreme Court directory excerpts for [MTCC](https://sc.judiciary.gov.ph/cebu-municipal-trial-court-in-cities-mtcc-branch-1-mandaue-city/) and [RTC](https://sc.judiciary.gov.ph/cebu-regional-trial-court-rtc-branch-28-mandaue-city/) | Both associate Mandaue City with Cebu. Multiple court types exist in the city. | Geography can narrow a search. No inference of judicial region, responsible court, available branch, station label or identifier. |
| 04:49 | [Supreme Court payment notice, 4 July 2023](https://sc.judiciary.gov.ph/important-notice-jeps-payment-guidelines/) | Refers to OCA Circular 203-2023, exceptions for court collections and the official Help Center. | Historical scope only. No field order or register classification established. |
| 04:49–04:51 | [FAQ](https://sc.judiciary.gov.ph/faq/), [linked guide](https://sc.judiciary.gov.ph/wp-content/uploads/2023/06/Step-by-Step-Guide-in-using-JEPS.jpg), [Help Center](https://help-epayment.judiciary.gov.ph/index.html) | FAQ links to the [portal](https://epayment.judiciary.gov.ph/). The guide image was inaccessible via web retrieval and a separate direct read timed out. Help Center unavailable via the web reader. | No claim about the contents of the image or help materials. The web reader returned no usable calculator controls from the portal shell. |
| 04:49–04:50 | [Portal](https://epayment.judiciary.gov.ph/) and official-domain searches for access and reuse terms | No explicit permission for bulk extraction or republication of option lists established from the accessible materials. | Keep bulk collection off. Check displayed terms and publication rights before releasing additional observations. No site assets, contact details or fee figures reproduced here. |

## Reconciliation with the preserved draft

- The [draft README](research/haiku-v0/README.md) distinguishes initial dropdowns from script-derived structure. Its [macro diagram](research/haiku-v0/docs/macro-flow.mmd) colours some later blocks as verified. Public documentation checked here cannot substantiate that colouring, turn internal blocks into visible step numbers or establish a seven-to-nine mapping.
- The [draft dataset](research/haiku-v0/data/flow.v0.json) treats requiredness, an apparent skip rule and several alias implications as executable assumptions. Even an exact service label would establish only a choice, not which transaction it covers. Treat those dependencies as leads for contextual observation.
- The [Mandaue example](research/haiku-v0/docs/example-notarial-mandaue.mmd) and [seed fixtures](research/haiku-v0/HANDOFF.md) assume a branch question. Keep the transaction at a coverage gap until the responsible office, service, basis and ordered route are observed together. Do not ask a visitor to choose between speculative categories.
- The [old console snippet](research/haiku-v0/tools/harvest-dropdowns.js) reads native controls broadly and records limited parent context. Retain it for provenance only. Use the [bounded capture procedure](capture.md) for new observations.

First verify the register purchase path for Mandaue with the owner, including whether a local path exists. Then enumerate one observed service and parent combination at a time. A missing capture never proves that an option is absent.

## Direct interface check and coverage report

At approximately 04:52 UTC on 18 December 2026 a separate local browser inspection of the [Assessment Calculator](https://epayment.judiciary.gov.ph/AssessmentCalculator) reached Request Details without authentication. The accessible tree showed 1/7, both labelled comboboxes and Next. Read-only DOM inspection confirmed two native selects in that order. The [record](../data/observations/request.json) preserves option value attributes and exact text in DOM order. Both controls had nonzero width. Neither control nor any option had a disabled attribute and no option had a hidden attribute. Both initial selections were prompts with value -1. These are observed HTML values, potentially positional, with no claim of stable backend identity. The asterisks are visible. No validation was triggered.

| Batch | Observed | Enumerated | Missing evidence |
| --- | ---: | ---: | --- |
| Initial Request Details | 2 lists | 2 lists, 3 services and 2 payor choices | Requiredness and behaviour after changes |
| Mandaue register purchase | 0 complete routes | 0 downstream lists | Availability, classification, office, basis, ordering and conditions |
| Case filing, applications/motions/requests, other services | 0 complete routes | 0 downstream lists | Each applicable parent combination and court cascade |

No dropdown was changed. Next is an owner-only transition. Total possible contexts are unknown. The initial lists describe the default state only. Review each service in displayed order after the Mandaue investigation. For each permitted context record relevant service and payor selections, then actual parent choices as encountered. Reconcile changed or missing options separately before adding another context. The evidence does not support nationwide coverage.
