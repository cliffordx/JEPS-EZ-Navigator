/*
 * harvest-dropdowns.js
 * Read-only. Run by the owner in their own browser console on the
 * Assessment Calculator page, after selecting the parent values by hand.
 *
 * It only READS the <select> elements currently on the page.
 * It does not click, submit, type into any field, or call any server action.
 *
 * Usage: paste into DevTools console, then copy the printed CSV.
 * Set the context fields below before running.
 */
(() => {
  const context = {
    service_type: "",   // e.g. "Filing of Applications, Motions, or Requests"
    court_level: "",    // e.g. "RTC"
    parent_field: "",   // the field you changed by hand, e.g. "judicialRegion"
    parent_value: ""    // the value you chose for that field
  };

  const observed_on = new Date().toISOString().slice(0, 10);
  const esc = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["service_type", "court_level", "parent_field", "parent_value",
     "field", "option_value", "option_label", "observed_on"]
  ];

  const selects = [...document.querySelectorAll("select")];
  for (const sel of selects) {
    const field =
      sel.getAttribute("aria-label") ||
      sel.name ||
      sel.id ||
      (sel.closest("label, .form-group, div")?.innerText || "").trim().split("\n")[0] ||
      "unlabelled";
    for (const opt of sel.options) {
      if (opt.value === "-1" || /^select /i.test(opt.text.trim())) continue; // skip placeholders
      rows.push([
        context.service_type, context.court_level, context.parent_field, context.parent_value,
        field, opt.value, opt.text.trim(), observed_on
      ].map(esc).join(","));
    }
  }

  const csv = rows.map((r) => (Array.isArray(r) ? r.map(esc).join(",") : r)).join("\n");
  console.log(`Found ${selects.length} select element(s). Copy the CSV below:\n` + csv);
  return csv;
})();
