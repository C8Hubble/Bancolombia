import { formatCurrency } from "./formato.js";
import { DAILY_LIMITS, accountStatus, readPreferences, renderStatusTag, savePreferences } from "./preferencias.js";

const switches = document.querySelectorAll(".switch[data-preference]");
const limitButtons = document.querySelectorAll("[data-limit]");
const limitValue = document.querySelector("#daily-limit-value");
const freezeButton = document.querySelector("#freeze-account");
const freezeLabel = document.querySelector("#freeze-label");
const transferLink = document.querySelector("#transfer-link");

let selectedAccount = null;

function renderTransferLink() {
  if (accountStatus(selectedAccount).modifier === "active") {
    transferLink.href = `operaciones.html?accountId=${encodeURIComponent(selectedAccount.id)}`;
    transferLink.removeAttribute("aria-disabled");
  } else {
    transferLink.removeAttribute("href");
    transferLink.setAttribute("aria-disabled", "true");
  }
}

function renderFreezeState(frozen) {
  const cardSelector = `[data-account-id="${CSS.escape(String(selectedAccount.id))}"] .account-status`;

  freezeButton.disabled = false;
  freezeLabel.textContent = frozen ? "Descongelar cuenta" : "Congelar cuenta temporalmente";
  document.querySelectorAll(`#detail-account-status, ${cardSelector}`).forEach((tag) => renderStatusTag(tag, selectedAccount));
  renderTransferLink();
}

function renderPreferences() {
  const preferences = readPreferences(selectedAccount.id);
  const dailyLimit = DAILY_LIMITS.includes(preferences.dailyLimit) ? preferences.dailyLimit : DAILY_LIMITS[1];

  switches.forEach((input) => {
    input.disabled = false;
    input.checked = Boolean(preferences[input.dataset.preference]);
  });
  limitButtons.forEach((button) => {
    button.disabled = false;
    button.setAttribute("aria-pressed", String(Number(button.dataset.limit) === dailyLimit));
  });
  limitValue.textContent = formatCurrency(dailyLimit);
  renderFreezeState(preferences.frozen);
}

switches.forEach((input) => {
  input.addEventListener("change", () => {
    savePreferences(selectedAccount.id, { [input.dataset.preference]: input.checked });
  });
});

limitButtons.forEach((button) => {
  button.addEventListener("click", () => {
    savePreferences(selectedAccount.id, { dailyLimit: Number(button.dataset.limit) });
    renderPreferences();
  });
});

freezeButton.addEventListener("click", () => {
  const { frozen } = readPreferences(selectedAccount.id);
  const message = frozen
    ? "¿Quieres descongelar esta cuenta?"
    : "¿Quieres congelar esta cuenta? No podrás transferir desde ella hasta que la descongeles.";

  if (!window.confirm(message)) return;
  savePreferences(selectedAccount.id, { frozen: !frozen });
  renderFreezeState(!frozen);
});

document.addEventListener("account:selected", (event) => {
  selectedAccount = event.detail.account;
  renderPreferences();
});
