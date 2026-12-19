// Evaluate once as an expression in DevTools. No listeners, network or form writes.
(() => {
  const screens = [
    { serviceType: "Service Type", payorType: "Payor Type" },
    {
      courtLevel: "Court Level",
      courtType: "Court Type",
      judicialRegion: "Judicial Region",
      province: "Province",
      courtStation: "Court Station/Office",
    },
    { caseCategory: "Case Category", caseType: "Case Type" },
  ];
  const fields = Object.keys(Object.assign({}, ...screens));
  const source = "https://epayment.judiciary.gov.ph/AssessmentCalculator";
  const visible = (node) =>
    node.checkVisibility({ visibilityProperty: true, opacityProperty: true }) &&
    !node.closest("[hidden],[aria-hidden=true]");
  const enabled = (node) =>
    !node.closest(":disabled,[aria-disabled=true],[inert]");
  const identifier = (value) => {
    if (value == null || value === "") return null;
    if (!/^[a-z0-9_-]{1,48}$/i.test(value) || /\d{8}/.test(value))
      throw Error("Inspect option identifier privately");
    return value;
  };
  const text = (value) => {
    const label = value?.trim();
    if (
      !label ||
      label.length > 180 ||
      /[@₱<>]|\b(?:php|peso|pesos)\b|\d[.,]\d\d\b|\d{7}/i.test(label)
    )
      throw Error("Inspect option label privately");
    return label;
  };

  function guard() {
    if (
      location.origin + location.pathname !== source ||
      [
        ...document.querySelectorAll(
          'input[type=email],input[type=password],input[autocomplete=one-time-code], [id*="captcha" i], [id*="otp" i], dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]',
        ),
      ].some(visible)
    )
      throw Error("Stop for owner review of page or sensitive prompt");
    const counters = [...document.querySelectorAll("[role=progressbar]")]
      .filter(visible)
      .map((e) => e.textContent.trim())
      .filter((t) => /^\d+\/\d+$/.test(t));
    if (counters.length !== 1 || !/^[123]\/7$/.test(counters[0]))
      throw Error("Stop outside screens 1–3");
    return Number(counters[0][0]);
  }

  function snapshot({ selector, field, parents, complete }, step) {
    const expected = screens[step - 1][field];
    if (!expected) throw Error("Unexpected field for screen");
    const matches = document.querySelectorAll(selector);
    const control = matches[0];
    if (
      matches.length !== 1 ||
      !control.matches("select,[role=combobox],[role=listbox]") ||
      control.matches("input,textarea") ||
      !visible(control)
    )
      throw Error("Select one known catalogue dropdown");
    const native = control.matches("select");
    const list = control.matches("[role=combobox]")
      ? document.getElementById(control.getAttribute("aria-controls"))
      : control;
    if (
      !list ||
      (!native && !list.matches("[role=listbox]")) ||
      control.closest("[aria-busy=true]") ||
      list.closest("[aria-busy=true]")
    )
      return null;

    const label = text(
      control.getAttribute("aria-label") ||
        document.getElementById(control.getAttribute("aria-labelledby"))
          ?.textContent ||
        control.labels?.[0]?.textContent,
    );
    if (label.replace(/\s*\*$/, "") !== expected || !visible(list))
      throw Error("Unexpected catalogue label or hidden list");
    const nodes = native
      ? [...control.options]
      : [...list.querySelectorAll("[role=option]")];
    const shown = visible(control) && visible(list);
    const options = nodes.map((node, order) => ({
      id: identifier(node.getAttribute(native ? "value" : "data-value")),
      label: text(
        native
          ? node.label
          : node.getAttribute("aria-label") || node.textContent,
      ),
      order,
      visible:
        shown &&
        (native
          ? !node.closest("[hidden],[aria-hidden=true]") &&
            getComputedStyle(node).display !== "none"
          : visible(node)),
      enabled: enabled(control) && enabled(node),
    }));
    return {
      step,
      field,
      parents,
      label,
      visible: shown,
      enabled: enabled(control),
      options,
      complete:
        complete === true &&
        native &&
        shown &&
        enabled(control) &&
        options.length > 0 &&
        options.every((o) => o.id !== null) &&
        new Set(options.map((o) => o.id)).size === options.length,
    };
  }

  function validate({ selector, field, parents, dependsOn, complete }) {
    if (
      !fields.includes(field) ||
      !Array.isArray(dependsOn) ||
      !parents ||
      Object.keys(parents).length !== dependsOn.length ||
      new Set(dependsOn).size !== dependsOn.length ||
      dependsOn.some(
        (k) =>
          !fields.includes(k) ||
          fields.indexOf(k) >= fields.indexOf(field) ||
          !Object.hasOwn(parents, k) ||
          typeof parents[k] !== "string" ||
          parents[k] === "-1" ||
          !identifier(parents[k]),
      )
    )
      throw Error("Check declared dependencies and all selected parent IDs");
    return {
      selector,
      field,
      complete,
      parents: Object.fromEntries(dependsOn.map((k) => [k, parents[k]])),
    };
  }

  let nextRead = 0;
  return async function capture(input) {
    if (Date.now() < nextRead)
      throw Error("Wait five seconds between captures");
    nextRead = Date.now() + 5000;
    const batch = Array.isArray(input);
    const requests = (batch ? input : [input]).map(validate);
    const step = guard();
    if (
      !requests.length ||
      requests.length > Object.keys(screens[step - 1]).length ||
      new Set(requests.map((r) => r.field)).size !== requests.length
    )
      throw Error("Check batch size and duplicate fields");
    const shared = new Map();
    for (const r of requests)
      for (const [key, value] of Object.entries(r.parents)) {
        if (shared.has(key) && shared.get(key) !== value)
          throw Error("Conflicting parent IDs");
        shared.set(key, value);
      }
    let previous,
      stable = 0;
    for (let attempt = 0; attempt < 30; attempt++) {
      if (guard() !== step) throw Error("Screen changed");
      const state = requests.map((r) => snapshot(r, step));
      const serialised = JSON.stringify(state);
      stable = state.every(Boolean) && serialised === previous ? stable + 1 : 0;
      if (stable >= 5) {
        const observedAt = new Date().toISOString();
        const observations = state.map((row) => ({
          source,
          observedAt,
          ...row,
        }));
        return batch ? observations : observations[0];
      }
      previous = serialised;
      await new Promise((done) => setTimeout(done, 200));
    }
    throw Error("Dropdown did not settle");
  };
})();
