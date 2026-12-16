import { updateAccountStatus } from "./api.js";
import { confirmAction } from "./confirmar.js";
import { canMakeMovements, canToggleBlock } from "./estado-cuenta.js";
import { accountTypeName, formatCurrency, lastDigits } from "./formato.js";
import { DAILY_LIMITS, readPreferences, savePreferences } from "./preferencias.js";
import { getSessionUserId } from "./sesion.js";

const sessionUserId = getSessionUserId();
const switches = document.querySelectorAll(".switch[data-preference]");
const limitButtons = document.querySelectorAll("[data-limit]");
const limitValue = document.querySelector("#daily-limit-value");
const freezeButton = document.querySelector("#freeze-account");
const freezeLabel = document.querySelector("#freeze-label");
const deleteButton = document.querySelector("#delete-account");
const deleteHint = document.querySelector("#delete-account-hint");
const feedback = document.querySelector("#security-feedback");
const transferLink = document.querySelector("#transfer-link");

let selectedAccount = null;

function isOwnAccount(account) {
  return Boolean(sessionUserId) && String(account?.userId) === sessionUserId;
}

function hasFunds(account) {
  return Number(account.balance) > 0 || Number(account.pocketsBalance) > 0;
}

function accountName(account) {
  return `${accountTypeName(account.type).toLowerCase()} **** ${lastDigits(account.number)}`;
}

function showFeedback(message) {
  feedback.textContent = message;
}

function renderTransferLink() {
  if (canMakeMovements(selectedAccount)) {
    transferLink.href = `operaciones.html?accountId=${encodeURIComponent(selectedAccount.id)}`;
    transferLink.removeAttribute("aria-disabled");
  } else {
    transferLink.removeAttribute("href");
    transferLink.setAttribute("aria-disabled", "true");
  }
}

function renderAccountActions() {
  const blocked = selectedAccount.status === "blocked";
  const withFunds = hasFunds(selectedAccount);

  freezeButton.disabled = !canToggleBlock(selectedAccount);
  freezeLabel.textContent = blocked ? "Descongelar cuenta" : "Congelar cuenta temporalmente";
  deleteButton.disabled = withFunds;
  deleteHint.hidden = !withFunds;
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
  renderAccountActions();
}

function disableControls() {
  selectedAccount = null;
  switches.forEach((input) => { input.disabled = true; });
  limitButtons.forEach((button) => { button.disabled = true; });
  limitValue.textContent = "—";
  freezeButton.disabled = true;
  deleteButton.disabled = true;
  deleteHint.hidden = true;
  transferLink.removeAttribute("href");
  transferLink.setAttribute("aria-disabled", "true");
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

freezeButton.addEventListener("click", async () => {
  const account = selectedAccount;
  if (!account || !isOwnAccount(account) || !canToggleBlock(account)) return;

  const blocking = account.status === "active";
  showFeedback("");
  const updated = await confirmAction({
    heading: blocking ? "¿Congelar esta cuenta?" : "¿Descongelar esta cuenta?",
    text: blocking
      ? `Mientras tu ${accountName(account)} esté congelada no podrá hacer transferencias, pagos ni retiros. Puedes descongelarla cuando quieras.`
      : `Tu ${accountName(account)} volverá a estar activa y podrá hacer transferencias, pagos y retiros.`,
    confirmLabel: blocking ? "Sí, congelar" : "Sí, descongelar",
    icon: blocking ? "❄" : "✓",
    danger: blocking,
    action: () => updateAccountStatus(account.id, sessionUserId, { status: blocking ? "blocked" : "active" }),
  });
  if (!updated) return;

  Object.assign(account, updated);
  document.dispatchEvent(new CustomEvent("account:updated", { detail: { account } }));
  showFeedback(blocking ? "La cuenta quedó congelada." : "La cuenta quedó activa de nuevo.");
});

deleteButton.addEventListener("click", async () => {
  const account = selectedAccount;
  if (!account || !isOwnAccount(account)) return;
  if (hasFunds(account)) {
    renderAccountActions();
    return;
  }

  showFeedback("");
  const closed = await confirmAction({
    heading: "¿Eliminar esta cuenta definitivamente?",
    text: `Tu ${accountName(account)} se cancelará y no podrás volver a usarla. Esta acción no se puede deshacer.`,
    confirmLabel: "Sí, eliminar cuenta",
    icon: "!",
    danger: true,
    action: () => updateAccountStatus(account.id, sessionUserId, { status: "closed", closedAt: new Date().toISOString() }),
  });
  if (!closed) return;

  Object.assign(account, closed);
  document.dispatchEvent(new CustomEvent("account:closed", { detail: { account } }));
  showFeedback(`La cuenta **** ${lastDigits(account.number)} fue eliminada.`);
});

document.addEventListener("account:selected", (event) => {
  selectedAccount = event.detail.account;
  showFeedback("");
  renderPreferences();
});

document.addEventListener("account:updated", (event) => {
  if (event.detail.account === selectedAccount) renderAccountActions();
});

document.addEventListener("account:cleared", disableControls);
