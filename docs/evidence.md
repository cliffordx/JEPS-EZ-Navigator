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
- The [Mandaue example](research/haiku-v0/docs/example-notarial-mandaue.mmd) and [seed fixtures](research/haiku-v0/HANDOFF.md) assume a branch question. The owner-led trace below established the clerk’s office directly, resolving that question for one path. Do not ask a visitor to choose between speculative categories.
- The [old console snippet](research/haiku-v0/tools/harvest-dropdowns.js) reads native controls broadly and records limited parent context. Retain it for provenance only. Use the [bounded capture procedure](capture.md) for new observations.

Enumerate one observed service and parent combination at a time. A missing capture never proves that an option is absent.

## Direct interface check and coverage report

At approximately 04:52 UTC on 18 December 2026 a separate local browser inspection of the [Assessment Calculator](https://epayment.judiciary.gov.ph/AssessmentCalculator) reached Request Details without authentication. The accessible tree showed 1/7, both labelled comboboxes and Next. Read-only DOM inspection confirmed two native selects in that order. The [record](../data/observations/request.json) preserves option value attributes and exact text in DOM order. Both controls had nonzero width. Neither control nor any option had a disabled attribute and no option had a hidden attribute. Both initial selections were prompts with value -1. These are observed HTML values, potentially positional, with no claim of stable backend identity. The asterisks are visible. No validation was triggered.

## Owner-led calculator trace · 18 December 2026

The [sanitised trace](../data/observations/mandaue.json) is transcribed from the owner-led session. Exact times were not recorded for these later screens. The owner reported choosing Other Services and Individual, advancing the form, completing private entries and previously obtaining a register using Notary Book Costs. Browser inspection verified the following visible states at the [calculator](https://epayment.judiciary.gov.ph/AssessmentCalculator).

| Screen | Observed navigation evidence |
| --- | --- |
| 1 · Request Details | Both options exist in the initial lists. The selected pair is owner-reported. |
| 2 · Court Details | Second Level Courts, REGIONAL TRIAL COURT, Region 07, CEBU, Office of the Clerk of Court, Mandaue City, Cebu |
| 3 · Case Details | Miscellaneous and Other Fees, Notary Book Costs. Two other notary book options were distinct. Required particulars stay on JEPS. |
| 4 · Personal Information | Applicant was the sole selectable Party Type in this context. |
| 5 · Basis of Fees | With Fee Exemption showed Yes and No. No was selected. No separate book quantity choice was observed in this state. |
| 6 · Assessment | Notary Book Costs and a displayed total beside TOTAL AMOUNT TO BE PAID. Proceed to Summary was available. |
| 7 · Summary | The office, category and case type matched. TOTAL AMOUNT showed a currency value. The trace ended before Confirm. |

The evidence establishes navigation for one path. It does not establish entitlement, delivery, current charges or completed payment. No private field entries, amount values or screenshots are part of the record.

| Batch | Contexts retained | Fully enumerated | Verified routes |
| --- | ---: | ---: | ---: |
| Request Details | 2 | 2 | 0 in isolation |
| Court Details | 5 | 4 | 0 in isolation |
| Case Details | 2 | 1 | 0 in isolation |
| Party Type and exemption | 2 | 2 | 0 in isolation |
| Combined through Summary | 11 | 9 | 1 |

Only the selected station and a subset of Case Types were retained. Missing entries cannot establish absence. [Next discovery batches](discovery.md) distinguish dropdown leads from official documentation. No nationwide denominator is known.

## Certification trace and combined inventory · 18 December 2026

The [second trace](../data/observations/certification.json) covers Certifying Copies of Document Fee - Sec. 7(j). The owner reported Other Services and Individual. The intermediate court choices follow the previously observed Mandaue path. The resulting clerk’s office was independently confirmed at Summary. The certification run did not separately recapture every intermediate selection.

- Case Details showed Miscellaneous and Other Fees and the ordinary certification option. Its HTML value was 2 and the archived variant was 3. Both particulars fields were mandatory. No entries were retained.
- Applicant was the sole available Party Type. Before the exemption answer no page field appeared. After No, Number of Pages appeared as required. Yes remains untested.
- Assessment showed the ordinary certification label and a formatted total. Summary showed the same office, certification label, TOTAL AMOUNT and Confirm. No payment or confirmation was performed. The displayed placeholder in the guide is independent of the site’s value.

| Highest evidence per intent | Count | What the guide may show |
| --- | ---: | --- |
| L1 · Catalogued | 5 | Three initial service options and two Mandaue Case Category options |
| L2 · Navigation observed | 14 | Mandaue context through a listed Case Type, no instructions beyond it |
| L3 · Requirements identified | 0 | Source-backed requirements alongside partial navigation, no full route |
| L4 · End-to-end | 2 | Seven screens through Summary for the observed conditions |
| Ungraded | 2 | Court enquiry and documentation-only clearance |

The 13 distinct dropdown contexts include two extra certification contexts for party and exemption. Eleven are enumerated. Station and Case Type remain partial. L3 has synthetic test coverage only. Levels describe evidence for the recorded context, never nationwide availability. No new JEPS requests were made to expand this inventory.
