# Capture existing catalogue lists on one screen

[The capture tool](../tools/capture.js) is excluded from the guide. It only reads explicitly targeted, already rendered dropdowns on screens 1–3. It has no navigation, clicks, selection changes, submissions, storage or network code. The portal itself may generate traffic or records independently. No request count or safe threshold is established.

**Use only an already open, authorised calculator screen during normal use.** Do not open, reload, advance, change a selection or expose another list for research. Never enter real or fictitious particulars to collect evidence. Stop before entering any particulars or accessing screen 4. Use synthetic pages locally for testing. No bulk collection or reuse permission has been established. Verify displayed terms, authority and permitted scope first. Stop if uncertain or if authentication, consent, confirmation, email, captcha, OTP or session warnings appear. The tool checks common markers only.

## Procedure

1. Check the visible step counter in Chromium and inspect the exact catalogue labels, option text and identifiers privately. Stop for any personal content, amounts, account pickers or ambiguous controls. Identify a unique CSS selector per reviewed control. Only native selects, visible ARIA listboxes and non-input comboboxes with an already visible linked listbox are supported.
2. Read the whole script. In a fresh DevTools console, type `const capture =` followed by the script expression in the same command. Do not bypass browser security warnings. Replace the two synthetic selectors below with reviewed selectors only if both lists are already present at the initial screen.

```js
await capture([
  {selector: '#example-service', field: 'serviceType', dependsOn: [], parents: {}},
  {selector: '#example-payor', field: 'payorType', dependsOn: [], parents: {}}
])
```

3. One object gives one observation. An array gives one batch sharing a timestamp and stability check. The tool restricts keys and labels to the displayed step. Screen 1 permits serviceType and payorType. Screen 2 permits courtLevel, courtType, judicialRegion, province and courtStation. Screen 3 permits caseCategory and caseType. Do not combine screens.
4. For each dependent list declare every relevant ancestor key in `dependsOn` and its selected non-personal option identifier as a string in `parents`, including prior screens. The tool checks declared consistency, not actual dependency completeness. Review every parent against available evidence. Discard any uncertain context.
5. Allow five seconds between calls. The script samples the DOM every 200 ms for up to six seconds and requires one second unchanged across the batch. This cannot prove loading is finished. Pass `complete: true` only for manually reviewed, fully loaded native lists. Custom lists remain partial. Do not interact during sampling.
6. Inspect the result privately. The source excludes query and fragment. Browser time is UTC. Option order starts at zero and includes placeholders. Labels exclude outer whitespace. Missing explicit IDs remain null. Do not promote prompts, unverified identifiers, disabled options or incomplete evidence into routes. Preserve only reviewed, sanitised observations. Never export full DOM, personal details, credentials, logs, profiles or screenshots.

Run `npm run e2e -- e2e/capture.spec.ts` after building. Fixtures intercept navigation before any connection to the portal, use synthetic markup and run offline.
