import { createAccount, isAccountNumberTaken } from "./api.js";
import { accountTypeName } from "./formato.js";
import { generateAccountNumber } from "./numero-cuenta.js";
import { getSessionUserId } from "./sesion.js";

const ACCOUNT_TYPES = ["savings", "checking"];
const ALIAS_MAX_LENGTH = 30;
const ALIAS_PATTERN = /^[\p{L}\p{N} ]*$/u;
const CONFIRM_LABEL = "Confirmar y abrir cuenta";

const sessionUserId = getSessionUserId();
const openButton = document.querySelector("#open-account-button");
const dialog = document.querySelector("#open-account-dialog");
const form = document.querySelector("#open-account-form");
const steps = dialog.querySelectorAll("[data-step]");
const typeError = document.querySelector("#account-type-error");
const aliasInput = document.querySelector("#account-alias");
const aliasError = document.querySelector("#account-alias-error");
const confirmTitle = document.querySelector("#open-account-confirm-title");
const confirmButton = document.querySelector("#open-account-confirm");
const backButton = document.querySelector("#open-account-back");
const retryButton = document.querySelector("#open-account-retry");
const result = dialog.querySelector('[data-step="result"]');
const resultTitle = document.querySelector("#open-account-result-title");

let request = null;
let busy = false;

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function holderName() {
  return document.querySelector("#customer-name").textContent.trim();
}

function showStep(name, focusTarget) {
  steps.forEach((step) => {
    step.hidden = step.dataset.step !== name;
  });
  focusTarget?.focus();
}

function showFieldError(element, message) {
  element.textContent = message;
  element.hidden = !message;
}

function readForm() {
  const data = new FormData(form);
  const type = data.get("account-type");
  const alias = String(data.get("alias") ?? "").trim().replace(/\s+/g, " ");
  const typeValid = ACCOUNT_TYPES.includes(type);

  let aliasMessage = "";
  if (alias.length > ALIAS_MAX_LENGTH) aliasMessage = `Usa máximo ${ALIAS_MAX_LENGTH} caracteres.`;
  else if (!ALIAS_PATTERN.test(alias)) aliasMessage = "Usa solo letras, números y espacios.";

  typeError.hidden = typeValid;
  showFieldError(aliasError, aliasMessage);
  aliasInput.setAttribute("aria-invalid", String(Boolean(aliasMessage)));

  if (!typeValid) {
    form.querySelector('input[name="account-type"]').focus();
    return null;
  }
  if (aliasMessage) {
    aliasInput.focus();
    return null;
  }
  return { type, alias };
}

function resetDialog() {
  form.reset();
  request = null;
  typeError.hidden = true;
  showFieldError(aliasError, "");
  aliasInput.removeAttribute("aria-invalid");
  setText("#open-account-holder", holderName());
  showStep("form");
}

function setBusy(value) {
  busy = value;
  confirmButton.disabled = value;
  backButton.disabled = value;
  confirmButton.textContent = value ? "Abriendo cuenta…" : CONFIRM_LABEL;
  dialog.setAttribute("aria-busy", String(value));
}

function errorMessage(error) {
  if (error instanceof TypeError) return "No hay conexión con el servidor. Verifica que el backend esté activo e intenta de nuevo.";
  return `${error.message}. Intenta de nuevo en unos minutos.`;
}

function showResult(success, payload) {
  result.classList.toggle("success", success);
  result.classList.toggle("error", !success);
  setText("#open-account-result-icon", success ? "✓" : "!");
  resultTitle.textContent = success ? "¡Tu cuenta fue abierta con éxito!" : "No pudimos abrir tu cuenta";
  setText(
    "#open-account-result-message",
    success
      ? `Tu ${accountTypeName(payload.type).toLowerCase()} quedó activa con el número ${payload.number}. Ya aparece en tu lista de cuentas.`
      : errorMessage(payload),
  );
  retryButton.hidden = success;
  showStep("result", resultTitle);
}

async function openAccount({ type, alias }) {
  const number = await generateAccountNumber(isAccountNumberTaken);
  const account = {
    userId: /^\d+$/.test(String(sessionUserId)) ? Number(sessionUserId) : String(sessionUserId),
    number,
    type,
    balance: 0,
    status: "active",
    createdAt: new Date().toISOString(),
    exempt4x1000: false,
  };
  if (alias) account.alias = alias;
  if (type === "savings") account.pocketsBalance = 0;

  const created = await createAccount(account);
  if (String(created?.userId) !== String(sessionUserId) || String(created?.number) !== String(number)) {
    throw new Error("La respuesta del servidor no corresponde a la cuenta solicitada");
  }
  return created;
}

openButton.disabled = !sessionUserId;

openButton.addEventListener("click", () => {
  if (!sessionUserId) return;
  resetDialog();
  dialog.showModal();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  request = readForm();
  if (!request) return;

  setText("#confirm-holder", holderName());
  setText("#confirm-type", accountTypeName(request.type));
  setText("#confirm-alias", request.alias || "Sin nombre");
  showStep("confirm", confirmTitle);
});

backButton.addEventListener("click", () => {
  showStep("form", form.querySelector('input[name="account-type"]:checked'));
});

confirmButton.addEventListener("click", async () => {
  if (busy || !request) return;
  setBusy(true);
  try {
    const account = await openAccount(request);
    document.dispatchEvent(new CustomEvent("account:created", { detail: { account } }));
    showResult(true, account);
  } catch (error) {
    console.error(error);
    showResult(false, error);
  } finally {
    setBusy(false);
  }
});

retryButton.addEventListener("click", () => showStep("confirm", confirmTitle));

dialog.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!busy) dialog.close();
  });
});

// Mientras se crea la cuenta no se puede cerrar con Esc.
dialog.addEventListener("cancel", (event) => {
  if (busy) event.preventDefault();
});

dialog.addEventListener("close", () => openButton.focus());
