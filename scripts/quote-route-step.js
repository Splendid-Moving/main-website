// Shares the opening quote step between the HTML build and the browser wizard.
// The first screen has the same layout before and after the wizard starts.
export function addressPicker(side, translate) {
  const label = translate(side === "from" ? "fromLabel" : "toLabel");
  return `<div class="wizard-field" data-address-slot="${side}">
    <label for="address-${side}">${label}</label>
    <gmp-place-autocomplete id="address-${side}" aria-label="${label}" included-region-codes="us" placeholder="${translate("addressPlaceholder")}"></gmp-place-autocomplete>
    <button class="manual-address-link" type="button" data-manual-address="${side}">${translate("manualAddress")}</button>
  </div>`;
}

export function routeStep(
  translate,
  renderAddress = (side) => addressPicker(side, translate),
  hint = "selectAddress",
) {
  return `<h1 id="step-title" tabindex="-1">${translate("routeTitle")}</h1>
    <p class="wizard-intro">${translate("routeIntro")}</p>
    <div class="address-fields">${renderAddress("from")}${renderAddress("to")}</div>
    <p class="wizard-hint">${translate(hint)}</p>`;
}
