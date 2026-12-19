# Public script evidence and limits

## Offline review · 18 December 2026, 05:43 UTC

The review used the [original bundle inventory](research/haiku-v0/data/flow.v0.json), [research notes](research/haiku-v0/README.md), [original access boundaries](research/haiku-v0/HANDOFF.md) and [later screen observations](evidence.md). No script bodies or versioned asset URLs were found in the research archive. Four indexed searches covering the public module name, page-count conditions and access terms yielded no independently usable script or applicable bulk-reuse grant. This review made zero direct JEPS network requests, downloaded zero bundles and created zero assessments. No new transaction requirement was established from code.

| Preliminary lead | Independent check | Remaining uncertainty |
| --- | --- | --- |
| Court-details block and dependent geography lists | The observed Mandaue path included Court Level, Court Type, Judicial Region, Province and Court Station/Office. | The complete parent dependencies for other services and courts remain unknown. |
| A case-details skip rule in the old draft | Both observed paths went through Case Details. | The proposed expression has no independently verified implementation in the archive. Never apply it to skip a step. |
| Conditional inputs in Basis of Fees | For ordinary certification, Number of Pages appeared as required after selecting No. For Notary Book Costs the same exemption answer showed no such input. | The full predicate and the Yes branch remain unknown. Archived-record certification and mediation need separate evidence. |
| Nine internal blocks | Both owner-led traces reached Summary at 7/7. | Internal names cannot determine visible step order, when an assessment is stored or the number of backend operations. |

## Future review without network traffic

Use only public static JavaScript already saved separately from account or session data and permitted for review. Inspect the source as text offline. Record the public module name, date, local content digest and the precise UI field and parent conditions observed. Distinguish a literal label from code that shows a field and from code that requires it. A field governed by a server-supplied flag stays unresolved without the relevant context. Retain only reviewed findings. Do not execute files, fetch missing assets, replay actions, export browser profiles or store responses. An option label or script reference alone cannot verify the subsequent assessment path.

No request budget can be derived from the observed screen count. A single interaction can cause multiple operations. No evidence establishes a safe threshold, a per-action count or absence of stored records before Confirm. Keep invented identities and test particulars exclusively in isolated offline fixtures.

### Offline marker inventory

Run `node tools/inspect-bundles.mjs /local/path/public-script.js` on one to eight pre-reviewed, locally stored UTF-8 JavaScript files (up to 16 MiB each). Use regular files on local disk outside the repository. Do not supply shared drives or cloud placeholders. Results follow argument order. Each record includes a SHA-256 digest, fixed marker categories, occurrence counts and the first eight zero-based UTF-16 character offsets per category. Paths and source snippets are omitted. The tool performs a text search only. Comments, unrelated code and translated or minified identifiers can produce false positives or omissions. Matches cannot promote a route automatically. The regression tests use synthetic files only.

## Completed offline examination · 18 December 2026

All 101 owner-saved JavaScript files were read as text and indexed in [the content-digest inventory](../data/observations/bundle-inventory.json). Raw sources remain outside the repository. The earlier lack of script bodies is superseded by this collection. Filename and digest identify the inspected version. Export provenance is owner-supplied, and no current server version was checked.

The decisive dependency is in JPayPublic_CW.RequestBlocks.Step5_BasicFeesWithExemption.mvc.js. Lines 699–706 populate the condition data through a server data action. Lines 936–941 copy its required-input list and derive visibility. No transaction-specific list can be reconstructed from that client rendering rule alone.

| File and lines | Verified static finding | Limit |
| --- | --- | --- |
| Step5_BasicFeesWithExemption.mvc.js, 534–597 | Repeats the supplied list, displaying fieldName, binding fieldValue and using fieldCode for validation. Each repeated input is mandatory text. | Does not supply the per-transaction records. |
| Step5_BasicFeesWithExemption.mvc.js, 939–955 | Yes exposes the exemption condition. Required inputs are visible for No, or when a condition and exemption choice are populated. | Empty lists display no repeated input. Yes branch was not independently followed live. |
| Step5_BasicFeesWithExemption.mvc.js, 718–719, 759–762 | Client events refresh condition data. | Reading this source does not establish server side effects or request volume. |
| JPayPublic.MainFlow.AssessmentCalculator.mvc.js, 384 and 437 | Passes the selected case-type code as CollectionTypeId. | The code value is contextual, not an inferred classification. |
| Step2_CourtDetails.mvc.js, 455, 525, 596, 667, 737 | Dropdown sources are fetched court levels, courts by level, judicial regions, provinces by region and court offices. | Lists and server filtering remain unavailable offline. |
| Step3_CaseDetails.mvc.js, 423 and 682–727 | The category and collection lists come from server data. The selected category and case type are resolved against returned records. | The saved client code cannot enumerate the returned categories or case types. |
| Step4_PersonalInformation.mvc.js, 393 | Party Type is populated by a lookup keyed to Case Category. | The lookup does not establish that Applicant is the only option outside the observed routes. |

The Number of Pages mapping remains supported by the certification observation. The bundle confirms how such a field is rendered, but supplies no additional verified transaction-to-field mapping. No new L3 or L4 route is promoted. No JEPS requests, authentication, server-action replay or bundle execution occurred.

Independent review also traced AssessmentCalculator.mvc.js lines 1107–1130 to SaveBL on Summary confirmation. Step6_Assessment.mvc.js lines 1168–1188 fetch assessment data before that confirmation. An explicit save at Confirm does not prove that previous server actions leave no records. Preserve the passive collection workflow.
