# One dropdown at a time

This is a local research tool. It is excluded from the public guide. No capture has been approved for bulk collection. Before each session check current portal terms and permission for the intended scope and reuse. Stop if uncertain. Use only an authorised account and the normal interactive portal. The owner handles authentication, transitions and any control that may change state. Never automate a server action or payment. Stop at any email prompt, sign-in, OTP, captcha, consent, confirmation or session warning. The script checks common markers but cannot reliably detect every prompt.

## Owner procedure

1. Start with the notarial register book request for Mandaue. Observe the actual labels before classifying it. Do not select a guessed service or court. Inventory the initial service and payor lists separately, then review further contexts individually. Only proceed under a confirmed parent selection. Record each relevant catalogue parent including earlier screens, using non-personal option identifiers. Stop if any relevant dependency is unknown or sensitive.
2. On the Assessment Calculator, wait for loading to finish. Inspect just one known catalogue dropdown in Chromium DevTools. Identify a unique CSS selector for its native select, ARIA listbox or ARIA combobox linked by aria-controls. For custom lists the owner must expose the list first if safe. Check all visible options, labels and underlying values for private information, payment details or amounts **before** running anything. Never target a user/account picker. Unsupported markup or sensitive content ends that capture.
3. Review [the entire script](../tools/capture.js). In a fresh console type `const capture =` followed by that expression in the same command. Do not bypass browser security warnings. Run one request after replacing the example selector with the inspected selector. This example assumes an independently confirmed root field.

```js
await capture({selector: '#example', field: 'serviceType', dependsOn: [], parents: {}})
```

4. For dependent fields list all parent keys in `dependsOn` and supply each corresponding option ID as a string in `parents`. The script checks declared completeness only. Compare the returned context against every prior selection before accepting it. The stable research keys are serviceType, payorType, courtLevel, courtType, judicialRegion, province, courtStation, caseCategory, caseType, partyType, basisOfFees and withFeeExemption. These keys do not establish that a field exists or is required.
5. Wait at least five seconds between requests. The script samples DOM state every 200 ms for up to six seconds and requires one second unchanged. An idle interval cannot prove loading has finished. Compare against the final screen, discard stale results and repeat separately if needed. Only pass `complete: true` for a visible enabled native list manually confirmed fully loaded. Custom lists always remain partial because of filtering and virtualisation.
6. Inspect the result privately. The source excludes query and fragment. Time is UTC from the browser. Order starts at zero and includes placeholders. Visibility denotes rendered control and non-hidden option markup, independent of viewport or native menu expansion. Missing explicit option values remain null. Compare exact labels after trimming outer whitespace. Reject ambiguous, empty or duplicate identifiers before promotion. Do not export full DOM, logs, profiles, screenshots, private IDs or credentials. Review manually even if the automated checks pass. Store only sanitised JSON observations for review. Never import directly into verified routes.

## Verification

Run `npm run e2e -- e2e/capture.spec.ts`. The fixture intercepts all requests before navigation and uses synthetic HTML. The script reads only the specified dropdown and prompt markers. It cannot determine legal applicability, dependency completeness or whether a transaction is supported.
