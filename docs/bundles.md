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
