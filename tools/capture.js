// Evaluate once as an expression in DevTools. No listeners, network or form writes.
(() => {
  const fields = new Set([
    'serviceType', 'payorType', 'courtLevel', 'courtType', 'judicialRegion',
    'province', 'courtStation', 'caseCategory', 'caseType', 'partyType',
    'basisOfFees', 'withFeeExemption'
  ])
  const source = 'https://epayment.judiciary.gov.ph/AssessmentCalculator'
  const visible = node => node.checkVisibility({visibilityProperty: true, opacityProperty: true})
    && !node.closest('[hidden],[aria-hidden=true]')
  const enabled = node => !node.closest(':disabled,[aria-disabled=true],[inert]')
  const identifier = value => {
    if (value == null || value === '') return null
    if (!/^[a-z0-9_-]{1,48}$/i.test(value) || /\d{8}/.test(value))
      throw Error('Inspect option identifier privately')
    return value
  }
  const text = value => {
    const label = value?.trim()
    if (!label || label.length > 180 || /[@₱<>]|\b(?:php|peso|pesos)\b|\d[.,]\d\d\b|\d{7}/i.test(label))
      throw Error('Inspect option label privately')
    return label
  }

  function guard() {
    if (location.origin + location.pathname !== source ||
        [...document.querySelectorAll('input[type=email],input[type=password],input[autocomplete=one-time-code], [id*="captcha" i], [id*="otp" i], dialog[open],[role=dialog],[role=alertdialog],[aria-modal=true]')].some(visible))
      throw Error('Stop for owner review of page or sensitive prompt')
  }

  function snapshot(selector) {
    guard()
    const matches = document.querySelectorAll(selector)
    const control = matches[0]
    if (matches.length !== 1 || !control.matches('select,[role=combobox],[role=listbox]'))
      throw Error('Select one known catalogue dropdown')
    const native = control.matches('select')
    const list = control.matches('[role=combobox]')
      ? document.getElementById(control.getAttribute('aria-controls')) : control
    if (!list || (!native && !list.matches('[role=listbox]')) ||
        control.closest('[aria-busy=true]') || list.closest('[aria-busy=true]')) return null

    const label = text(control.getAttribute('aria-label') ||
      document.getElementById(control.getAttribute('aria-labelledby'))?.textContent ||
      control.labels?.[0]?.textContent)
    const nodes = native ? [...control.options] : [...list.querySelectorAll('[role=option]')]
    const shown = visible(control) && visible(list)
    const options = nodes.map((node, order) => ({
      id: identifier(node.getAttribute(native ? 'value' : 'data-value')),
      label: text(native ? node.label : node.getAttribute('aria-label') || node.textContent),
      order,
      visible: shown && (native
        ? !node.closest('[hidden],[aria-hidden=true]') && getComputedStyle(node).display !== 'none'
        : visible(node)),
      enabled: enabled(control) && enabled(node)
    }))
    return {label, visible: shown, enabled: enabled(control), options}
  }

  let nextRead = 0
  return async function capture({selector, field, parents, dependsOn, complete = false}) {
    if (Date.now() < nextRead) throw Error('Wait five seconds between captures')
    nextRead = Date.now() + 5000
    if (!fields.has(field) || !Array.isArray(dependsOn) ||
        Object.keys(parents).length !== dependsOn.length ||
        new Set(dependsOn).size !== dependsOn.length ||
        dependsOn.some(key => key === field || !fields.has(key) ||
          !Object.hasOwn(parents, key) || typeof parents[key] !== 'string' || !identifier(parents[key])))
      throw Error('Check declared dependencies and all selected parent IDs')
    const context = Object.fromEntries(dependsOn.map(key => [key, parents[key]]))
    let previous, stable = 0
    for (let attempt = 0; attempt < 30; attempt++) {
      const state = snapshot(selector)
      const serialised = JSON.stringify(state)
      stable = state && serialised === previous ? stable + 1 : 0
      if (stable >= 5) {
        return {
          source, observedAt: new Date().toISOString(), field, parents: context, ...state,
          complete: complete === true && state.visible && state.enabled &&
            state.options.length > 0 && document.querySelector(selector).matches('select')
        }
      }
      previous = serialised
      await new Promise(done => setTimeout(done, 200))
    }
    throw Error('Dropdown did not settle')
  }
})()
