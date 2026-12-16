import { getLatestTransactions } from "./api.js";
import { accountTypeName, formatShortDate, formatSignedAmount, lastDigits } from "./formato.js";

const MOVEMENTS_LIMIT = 3;

const MOVEMENT_TYPES = {
  deposit: { label: "Depósito", icon: "bi-arrow-down-left", income: true },
  transfer: { label: "Transferencia enviada", icon: "bi-arrow-up-right", income: false },
  withdrawal: { label: "Retiro", icon: "bi-cash-coin", income: false },
};
const UNKNOWN_TYPE = { label: "Movimiento", icon: "bi-arrow-left-right", income: false };

const list = document.querySelector("#movement-list");
const statusMessage = document.querySelector("#movements-status");
const accountLabel = document.querySelector("#movements-account");
const template = document.querySelector("#movement-template");

// Evita que una respuesta lenta de una cuenta anterior pinte sobre la cuenta seleccionada ahora.
let currentRequest = 0;

function showStatus(message) {
  statusMessage.textContent = message;
  statusMessage.hidden = !message;
}

function createMovement(transaction) {
  const type = MOVEMENT_TYPES[transaction.type] ?? UNKNOWN_TYPE;
  const item = template.content.firstElementChild.cloneNode(true);
  const date = item.querySelector(".movement-date");

  item.classList.add(type.income ? "income" : "expense");
  item.querySelector(".movement-icon i").classList.add(type.icon);
  item.querySelector(".movement-title").textContent = transaction.description?.trim() || type.label;
  date.textContent = formatShortDate(transaction.date);
  if (!Number.isNaN(new Date(transaction.date).getTime())) date.dateTime = transaction.date;
  item.querySelector(".movement-amount").textContent = formatSignedAmount(transaction.amount, type.income);
  return item;
}

async function showLatestMovements(account) {
  const request = ++currentRequest;

  accountLabel.textContent = `${accountTypeName(account.type)} **** ${lastDigits(account.number)}`;
  list.replaceChildren();
  list.setAttribute("aria-busy", "true");
  showStatus("Cargando movimientos…");

  try {
    const transactions = await getLatestTransactions(account.id, MOVEMENTS_LIMIT);
    if (request !== currentRequest) return;

    list.replaceChildren(...transactions.map(createMovement));
    showStatus(transactions.length ? "" : "Esta cuenta aún no tiene movimientos.");
  } catch (error) {
    if (request !== currentRequest) return;
    console.error(error);
    showStatus("No se pudieron cargar los movimientos. Intenta de nuevo en unos minutos.");
  } finally {
    if (request === currentRequest) list.removeAttribute("aria-busy");
  }
}

document.addEventListener("account:selected", (event) => {
  showLatestMovements(event.detail.account);
});

// Sin cuentas que mostrar (por ejemplo, después de eliminar la última).
document.addEventListener("account:cleared", () => {
  currentRequest += 1;
  accountLabel.textContent = "";
  list.replaceChildren();
  list.removeAttribute("aria-busy");
  showStatus("Selecciona una cuenta para ver sus movimientos.");
});
