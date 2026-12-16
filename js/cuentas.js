import { getOwnedAccountsByUser, getUserById } from "./api.js";
import {
  accountTypeName,
  accountTypeYield,
  formatCurrency,
  formatLongDate,
  formatShortDate,
  formatYield,
  initials,
  lastDigits,
  toLocalIsoDate,
} from "./formato.js";
import { isVisible, renderStatusTag } from "./estado-cuenta.js";
import { clearSession, getSessionUserId } from "./sesion.js";
import { getSessionUserId } from "./sesion.js";

const sessionUserId = getSessionUserId(); 


const accountList = document.querySelector("#account-list");
const accountsMessage = document.querySelector("#accounts-status");
const cardTemplate = document.querySelector("#account-card-template");
const copyButton = document.querySelector("#copy-account-number");
const copyFeedback = document.querySelector("#copy-feedback");
const certificateButton = document.querySelector("#download-certificate");
const copyIcon = document.querySelector("#copy-icon");
const copyText = document.querySelector("#copy-text");
const COPY_LABEL = copyText.textContent;
const COPY_ICON = "bi-copy";

let accounts = [];
let selectedAccount = null;
let customer = null;
let copyTimer;

function setText(selector, value) {
  document.querySelector(selector).textContent = value;
}

function renderToday() {
  const today = new Date();
  const dateElement = document.querySelector("#current-date");
  dateElement.textContent = formatLongDate(today);
  dateElement.dateTime = toLocalIsoDate(today);
}

function renderCustomer(user) {
  if (!user?.name) return;
  const firstName = user.name.trim().split(/\s+/)[0];
  setText("#customer-name", user.name);
  setText("#customer-avatar", initials(user.name));
  setText("#greeting", `Hola, ${firstName}`);
}

function showAccountsMessage(message) {
  accountsMessage.textContent = message;
  accountsMessage.hidden = !message;
}

function createAccountCard(account) {
  const item = cardTemplate.content.firstElementChild.cloneNode(true);
  const card = item.querySelector(".account-card");
  const radio = item.querySelector(".account-radio");
  const title = item.querySelector(".account-title");
  const typeName = accountTypeName(account.type);
  const digits = lastDigits(account.number);
  const titleId = `account-${account.id}-title`;

  card.dataset.accountId = account.id;
  card.setAttribute("aria-labelledby", titleId);
  title.id = titleId;
  title.textContent = `${typeName} terminada en ${digits}`;
  radio.value = account.id;
  radio.setAttribute("aria-label", `Seleccionar ${typeName.toLowerCase()} terminada en ${digits}`);
  radio.addEventListener("change", () => selectAccount(account));

  item.querySelector(".account-type").textContent = typeName;
  renderStatusTag(item.querySelector(".account-status"), account);
  item.querySelector(".account-number").textContent = `Nro. **** ${digits}`;
  item.querySelector(".account-balance").textContent = formatCurrency(account.balance);
  return item;
}

function showAccountDetails(account) {
  const exempt = account.exempt4x1000 === true;
  const exemption = document.querySelector("#detail-exemption");

  setText("#detail-account-title", account.alias || accountTypeName(account.type));
  renderStatusTag(document.querySelector("#detail-account-status"), account);
  setText("#detail-account-number", account.number);
  setText("#detail-account-balance", formatCurrency(account.balance));
  setText("#detail-pockets", Number.isFinite(account.pocketsBalance) ? formatCurrency(account.pocketsBalance) : "No aplica");
  setText("#detail-yield", formatYield(account.annualYield ?? accountTypeYield(account.type)));
  setText("#detail-opened", formatShortDate(account.createdAt));
  exemption.textContent = exempt ? "Cuenta exenta" : "No exenta";
  exemption.classList.toggle("green", exempt);
}

function selectAccount(account) {
  selectedAccount = account;
  showAccountDetails(account);
  document.dispatchEvent(new CustomEvent("account:selected", { detail: { account, customer } }));
}

function checkAndSelect(cardItem, account) {
  cardItem.querySelector(".account-radio").checked = true;
  copyButton.disabled = false;
  certificateButton.disabled = false;
  selectAccount(account);
}

function findCardItem(account) {
  return accountList.querySelector(`[data-account-id="${CSS.escape(String(account.id))}"]`)?.closest("li") ?? null;
}

function clearAccountDetails() {
  selectedAccount = null;
  setText("#detail-account-title", "Selecciona una cuenta");
  ["#detail-account-number", "#detail-account-balance", "#detail-pockets", "#detail-yield", "#detail-opened", "#detail-exemption"]
    .forEach((selector) => setText(selector, "—"));
  setText("#detail-account-status", "");
  document.querySelector("#detail-exemption").classList.remove("green");
  copyButton.disabled = true;
  certificateButton.disabled = true;
  document.dispatchEvent(new CustomEvent("account:cleared"));
}

async function loadCustomer(userId) {
  try {
    return await getUserById(userId);
  } catch (error) {
    console.warn("No se pudo cargar el cliente:", error);
    return null;
  }
}

async function loadAccounts() {
  if (!sessionUserId) {
    accountList.removeAttribute("aria-busy");
    showAccountsMessage("Tu sesión no está activa. Inicia sesión para ver tus cuentas.");
    return;
  }

  accountList.setAttribute("aria-busy", "true");
  showAccountsMessage("Cargando tus cuentas…");

  try {
    // Cliente y cuentas salen siempre del usuario de la sesión, nunca de los datos recibidos.
    const [userAccounts, user] = await Promise.all([getOwnedAccountsByUser(sessionUserId), loadCustomer(sessionUserId)]);
    accounts = userAccounts.filter(isVisible);
    customer = user;
    renderCustomer(customer);

    if (!accounts.length) {
      showAccountsMessage("No tienes cuentas registradas.");
      return;
    }

    accountList.replaceChildren(...accounts.map(createAccountCard));
    showAccountsMessage("");
    checkAndSelect(accountList.firstElementChild, accounts[0]);
  } catch (error) {
    console.error(error);
    showAccountsMessage("No se pudieron cargar tus cuentas. Inicia el backend con npm run dev e intenta de nuevo.");
  } finally {
    accountList.removeAttribute("aria-busy");
  }
}

function showCopyState(icon, label) {
  copyIcon.className = `bi ${icon}`;
  copyText.textContent = label;
}

copyButton.addEventListener("click", async () => {
  if (!selectedAccount) return;

  try {
    await navigator.clipboard.writeText(String(selectedAccount.number));
    showCopyState("bi-check2", "Copiado");
    copyFeedback.textContent = "Número de cuenta copiado";
  } catch {
    showCopyState("bi-exclamation-circle", "No se pudo copiar");
    copyFeedback.textContent = "No se pudo copiar el número de cuenta";
  }

  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    showCopyState(COPY_ICON, COPY_LABEL);
    copyFeedback.textContent = "";
  }, 2000);
});

// Cuenta recién abierta desde el modal: se agrega a la lista y queda seleccionada.
document.addEventListener("account:created", (event) => {
  const { account } = event.detail;
  if (!sessionUserId || String(account.userId) !== sessionUserId) return;

  const cardItem = createAccountCard(account);
  accounts.push(account);
  accountList.append(cardItem);
  showAccountsMessage("");
  checkAndSelect(cardItem, account);
  cardItem.scrollIntoView({ block: "nearest" });
});

// Cuenta congelada o descongelada: se actualiza su etiqueta en la tarjeta y en el detalle.
document.addEventListener("account:updated", (event) => {
  const { account } = event.detail;
  const tag = findCardItem(account)?.querySelector(".account-status");
  if (tag) renderStatusTag(tag, account);
  if (account === selectedAccount) renderStatusTag(document.querySelector("#detail-account-status"), account);
});

// Cuenta eliminada: sale de la lista y se selecciona la siguiente, si queda alguna.
document.addEventListener("account:closed", (event) => {
  const { account } = event.detail;
  findCardItem(account)?.remove();
  accounts = accounts.filter((item) => item !== account);

  const next = accounts[0];
  const nextItem = next && findCardItem(next);
  if (nextItem) {
    checkAndSelect(nextItem, next);
  } else {
    showAccountsMessage("No tienes cuentas registradas.");
    clearAccountDetails();
  }
});

document.querySelector("#cerrar-sesion").addEventListener("click", () => {
  clearSession();
  window.location.href = "../index.html";
});

renderToday();
loadAccounts();
