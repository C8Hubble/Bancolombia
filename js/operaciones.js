import {
  getUsers,
  getOwnedAccountsByUser,
  getAccountByNumber,
  getTransactions,
  createDeposit,
  createWithdrawal,
  createThirdPartyTransfer,
  createOwnTransfer,
} from "./api.js";
import { getSessionUserId } from "./sesion.js";

const sessionUserId = getSessionUserId(); 

const profileName = document.querySelector("#perfil-nombre");
const profileAvatar = document.querySelector("#perfil-avatar");
const greeting = document.querySelector("#saludo-usuario");
const currency = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});
const accountSelect = document.querySelector("#cuenta-origen");
const destinationField = document.querySelector("#campo-cuenta-destino");
const ownDestinationField = document.querySelector(
  "#campo-cuenta-destino-propia",
);
const destinationInput = document.querySelector("#cuenta-destino");
const ownDestinationSelect = document.querySelector("#cuenta-destino-propia");
const validateDestinationButton = document.querySelector(
  "#buscar-cuenta-destino",
);
const destinationStatus = document.querySelector("#estado-cuenta-destino");
const form = document.querySelector("#form-transferencia");
const amountInput = document.querySelector("#valor-transferencia");
const descriptionInput = document.querySelector("#descripcion-transferencia");
const summaryTotal = document.querySelector("#resumen-total");
const transferButton = document.querySelector("#operacion-transferir-terceros");
const ownTransferButton = document.querySelector(
  "#operacion-transferir-propias",
);
const savedOperationType = sessionStorage.getItem("operationType");
let operationType = [
  "deposit",
  "withdrawal",
  "third-party-transfer",
  "own-transfer",
].includes(savedOperationType)
  ? savedOperationType
  : null;
let accounts = [];
let destinationAccount = null;

function userInitials(name) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function updateProfile(user) {
  profileName.textContent = user.name;
  profileAvatar.textContent = userInitials(user.name);
  greeting.textContent = `Hola, ${user.name.split(" ")[0]}`;
}

const persistentAlert = (title, text, icon) =>
  Swal.fire({
    title,
    text,
    icon,
    timer: null,
    showConfirmButton: true,
    confirmButtonText: "Aceptar",
    allowOutsideClick: false,
    allowEscapeKey: false,
    didOpen: () => Swal.stopTimer(),
    confirmButtonColor: "#2C2A29",
  });

function amountValue() {
  return Number(amountInput.value.replace(/[^\d]/g, ""));
}
function selectedAccount() {
  return accounts.find((account) => String(account.id) === accountSelect.value);
}
function normalizeAccountNumber(value) {
  return String(value ?? "").replace(/\D/g, "");
}
function operationLabel(type) {
  return {
    deposit: "Depósito",
    withdrawal: "Retiro",
    "own-transfer": "Transferencia entre cuentas propias",
    "third-party-transfer": "Transferencia a terceros",
  }[type] || "Operación";
}
function receiptHtml(transaction, sourceAccount, destinationAccount, sourceBalance) {
  const receipt = transaction.receipt || {};
  const sourceNumber = receipt.sourceAccount || sourceAccount?.number || "No disponible";
  const destinationNumber = receipt.destinationAccount || destinationAccount?.number || "No aplica";
  const amount = receipt.amount || Math.abs(transaction.amount);
  const date = receipt.date || transaction.date;
  return `
    <div class="text-start small mt-3">
      <p class="mb-2"><b>Comprobante:</b> ${receipt.id || transaction.receiptId || transaction.id}</p>
      <p class="mb-1"><b>Operación:</b> ${operationLabel(operationType)}</p>
      <p class="mb-1"><b>Fecha:</b> ${new Date(date).toLocaleString("es-CO")}</p>
      <p class="mb-1"><b>Cuenta origen:</b> **** ${sourceNumber.slice(-4)}</p>
      <p class="mb-1"><b>Cuenta destino:</b> ${destinationAccount || receipt.destinationAccount ? `**** ${destinationNumber.slice(-4)}` : "No aplica"}</p>
      <p class="mb-1"><b>Valor:</b> ${currency.format(amount)} COP</p>
      <p class="mb-0"><b>Saldo después:</b> ${currency.format(receipt.balanceAfter ?? sourceBalance)} COP</p>
    </div>`;
}
function selectedOwnDestination() {
  return accounts.find(
    (account) => String(account.id) === ownDestinationSelect.value,
  );
}
function updateSummary() {
  const account = selectedAccount();
  const amount = amountValue();
  document.querySelector("#resumen-origen").textContent = account
    ? `Ahorros **** ${account.number.slice(-4)}`
    : "Sin cuenta";
  document.querySelector("#resumen-saldo").textContent = account
    ? `${currency.format(account.balance)} COP`
    : "Sin cuenta";
  const isOwnTransfer = operationType === "own-transfer";
  const isTransfer = isOwnTransfer || operationType === "third-party-transfer";
  const destination = isOwnTransfer
    ? selectedOwnDestination()
    : destinationAccount;
  document.querySelector("#resumen-destino-label").hidden = !isTransfer;
  document.querySelector("#resumen-destino").hidden = !isTransfer;
  document.querySelector("#resumen-destino").textContent = destination
    ? `Ahorros **** ${destination.number.slice(-4)}`
    : "Ingresa una cuenta";
  const decreasesBalance = operationType === "withdrawal" || isTransfer;
  const insufficientBalance =
    decreasesBalance && account && amount > Number(account.balance);
  const finalBalance = decreasesBalance
    ? Math.max(0, account?.balance - amount)
    : account?.balance + amount;
  summaryTotal.textContent =
    insufficientBalance
      ? "Saldo insuficiente"
      : account && operationType
        ? `${currency.format(finalBalance)} COP`
        : "Selecciona una operación";
}
function renderAccounts() {
  const selectedId = accountSelect.value;
  accountSelect.innerHTML = accounts
    .map(
      (account) =>
        `<option value="${account.id}">Cuenta de ahorros **** ${account.number.slice(-4)} — ${currency.format(account.balance)} COP</option>`,
    )
    .join("");
  ownDestinationSelect.innerHTML = accounts
    .map(
      (account) =>
        `<option value="${account.id}">Cuenta de ahorros **** ${account.number.slice(-4)} — ${currency.format(account.balance)} COP</option>`,
    )
    .join("");
  if (accounts.some((account) => String(account.id) === selectedId))
    accountSelect.value = selectedId;
  if (ownDestinationSelect.value === accountSelect.value) {
    const other = accounts.find(
      (account) => String(account.id) !== accountSelect.value,
    );
    if (other) ownDestinationSelect.value = String(other.id);
  }
  updateSummary();
}
function formatAmount() {
  const value = amountValue();
  amountInput.value = value ? value.toLocaleString("es-CO") : "";
  updateSummary();
}
function resetSuggestedAmount() {
  document
    .querySelectorAll("[data-monto]")
    .forEach((item) => item.setAttribute("aria-pressed", "false"));
  amountInput.value = "";
  updateSummary();
}
function applyOperation(type, resetAmount = false) {
  operationType = type;
  sessionStorage.setItem("operationType", type);
  const isWithdrawal = type === "withdrawal";
  const isThirdPartyTransfer = type === "third-party-transfer";
  const isOwnTransfer = type === "own-transfer";
  const isTransfer = isThirdPartyTransfer || isOwnTransfer;
  document
    .querySelector("#operacion-depositar")
    .setAttribute("aria-pressed", String(!isWithdrawal && !isTransfer));
  document
    .querySelector("#operacion-retirar")
    .setAttribute("aria-pressed", String(isWithdrawal));
  transferButton.setAttribute("aria-pressed", String(isThirdPartyTransfer));
  ownTransferButton.setAttribute("aria-pressed", String(isOwnTransfer));
  destinationField.hidden = !isThirdPartyTransfer;
  ownDestinationField.hidden = !isOwnTransfer;
  document.querySelector("#label-cuenta").textContent = isWithdrawal
    ? "Cuenta para retirar el dinero"
    : isTransfer
      ? "Cuenta origen"
      : "Cuenta para recibir el depósito";
  document.querySelector("#label-valor").textContent = isWithdrawal
    ? "Valor a retirar (COP)"
    : isTransfer
      ? "Valor a transferir (COP)"
      : "Valor a depositar (COP)";
  document.querySelector("#confirmar-transferencia span").textContent =
    isWithdrawal
      ? "Confirmar retiro"
      : isTransfer
        ? "Confirmar transferencia"
        : "Confirmar depósito";
  document.querySelector("#label-saldo-final").textContent = isWithdrawal
    ? "Saldo después del retiro"
    : isTransfer
      ? "Saldo después de transferir"
      : "Saldo después del depósito";
  if (resetAmount) resetSuggestedAmount();
}
async function loadAccounts(showError = true) {
  if (Swal.isVisible()) return;
  try {
    const [ownedAccounts, transactions] = await Promise.all([
      getOwnedAccountsByUser(sessionUserId),
      getTransactions(),
    ]);
    const transactionPositions = new Map(
      transactions.map((transaction, index) => [String(transaction.id), index]),
    );
    const latestTransactions = new Map();
    transactions.forEach((transaction) => {
      if (
        transaction.accountId === undefined ||
        transaction.accountId === null ||
        !Number.isFinite(Number(transaction.balanceAfter))
      ) return;
      const current = latestTransactions.get(String(transaction.accountId));
      if (
        !current ||
        new Date(transaction.date) > new Date(current.date) ||
        (new Date(transaction.date).getTime() === new Date(current.date).getTime() &&
          Number(transaction.id) > Number(current.id))
      ) {
        latestTransactions.set(String(transaction.accountId), transaction);
      }
    });
    const balances = new Map(
      ownedAccounts.map((account) => [String(account.id), Number(account.balance)]),
    );
    latestTransactions.forEach((transaction, accountId) => {
      balances.set(accountId, Number(transaction.balanceAfter));
    });
    const lastKnownTransactionPositions = new Map(
      [...latestTransactions].map(([accountId, transaction]) => [
        accountId,
        transactionPositions.get(String(transaction.id)),
      ]),
    );
    transactions.forEach((transaction, transactionPosition) => {
      if (
        transaction.accountId !== undefined ||
        Number.isFinite(Number(transaction.balanceAfter)) ||
        transaction.sourceAccountId === undefined ||
        transaction.destinationAccountId === undefined
      ) return;
      const amount = Number(transaction.amount);
      if (!Number.isFinite(amount) || amount <= 0) return;
      const sourceId = String(transaction.sourceAccountId);
      const destinationId = String(transaction.destinationAccountId);
      const lastSourcePosition = lastKnownTransactionPositions.get(sourceId);
      const lastDestinationPosition = lastKnownTransactionPositions.get(destinationId);
      if (
        balances.has(sourceId) &&
        (lastSourcePosition === undefined || transactionPosition > lastSourcePosition)
      ) {
        balances.set(sourceId, balances.get(sourceId) - amount);
      }
      if (
        balances.has(destinationId) &&
        (lastDestinationPosition === undefined || transactionPosition > lastDestinationPosition)
      ) {
        balances.set(destinationId, balances.get(destinationId) + amount);
      }
    });
    accounts = ownedAccounts.map((account) => {
      const balance = balances.get(String(account.id));
      return Number.isFinite(balance) ? { ...account, balance } : account;
    });
    renderAccounts();
  } catch (error) {
    accountSelect.innerHTML =
      '<option value="">No se pudieron cargar las cuentas</option>';
    if (showError)
      await persistentAlert(
        "Error de conexión",
        "Inicia el backend con npm run dev para cargar tus cuentas.",
        "error",
      );
  }
}

async function loadUsers() {
  try {
    const users = await getUsers();
    const selectedUser = users.find((user) => String(user.id) === String(sessionUserId));
    if (!selectedUser) throw new Error("La sesión no tiene un usuario válido");
    updateProfile(selectedUser);
    await loadAccounts();
  } catch (error) {
    await persistentAlert(
      "Error de conexión",
      "Inicia el backend con npm run dev para cargar los usuarios.",
      "error",
    );
  }
}

document.querySelectorAll("[data-monto]").forEach((button) =>
  button.addEventListener("click", () => {
    document
      .querySelectorAll("[data-monto]")
      .forEach((item) => item.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", "true");
    amountInput.value = Number(button.dataset.monto).toLocaleString("es-CO");
    updateSummary();
  }),
);
amountInput.addEventListener("input", formatAmount);
accountSelect.addEventListener("change", () => {
  if (destinationAccount?.id === selectedAccount()?.id)
    destinationAccount = null;
  updateSummary();
});
ownDestinationSelect.addEventListener("change", updateSummary);
destinationInput.addEventListener("input", () => {
  destinationAccount = null;
  destinationStatus.textContent = "";
  updateSummary();
});
async function validateDestination() {
  const destination = await getAccountByNumber(destinationInput.value);
  const source = selectedAccount();
  if (!destination) {
    destinationAccount = null;
    destinationStatus.textContent = "La cuenta no existe en accounts.";
    destinationStatus.className = "text-danger";
  } else if (source && destination.id === source.id) {
    destinationAccount = null;
    destinationStatus.textContent =
      "La cuenta destino debe pertenecer a otra persona.";
    destinationStatus.className = "text-danger";
  } else {
    destinationAccount = destination;
    destinationStatus.textContent = `Cuenta encontrada: **** ${destination.number.slice(-4)}`;
    destinationStatus.className = "text-success";
  }
  updateSummary();
  return destinationAccount;
}
validateDestinationButton.addEventListener("click", async () => {
  try {
    await validateDestination();
  } catch (error) {
    destinationAccount = null;
    destinationStatus.textContent = error.message;
    destinationStatus.className = "text-danger";
  }
});

document.querySelector("#operacion-depositar").addEventListener("click", () => {
  applyOperation("deposit", true);
});

document.querySelector("#operacion-retirar").addEventListener("click", () => {
  applyOperation("withdrawal", true);
});
transferButton.addEventListener("click", () =>
  applyOperation("third-party-transfer", true),
);
ownTransferButton.addEventListener("click", () =>
  applyOperation("own-transfer", true),
);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!operationType)
    return persistentAlert(
      "Selecciona una operación",
      "Elige depósito, retiro o alguna transferencia para continuar.",
      "info",
    );
  await loadAccounts(false);
  const account = selectedAccount();
  const amount = amountValue();
  if (!account)
    return persistentAlert(
      "Cuenta no disponible",
      "Espera a que se cargue tu cuenta origen o verifica que el backend esté iniciado.",
      "warning",
    );
  if (amount <= 0)
    return persistentAlert(
      "Revisa el monto",
      "Ingresa un valor numérico mayor que cero.",
      "warning",
    );
  const isWithdrawal = operationType === "withdrawal";
  const isOwnTransfer = operationType === "own-transfer";
  const isTransfer = operationType === "third-party-transfer" || isOwnTransfer;
  if ((isWithdrawal || isTransfer) && amount > Number(account.balance))
    return persistentAlert(
      "Saldo insuficiente",
      "No puedes realizar esta operación porque dejaría tu cuenta con saldo negativo.",
      "warning",
    );
  if (
    isOwnTransfer &&
    (!selectedOwnDestination() || selectedOwnDestination().id === account.id)
  )
    return persistentAlert(
      "Cuenta destino no válida",
      "Selecciona otra cuenta propia como destino.",
      "warning",
    );
  if (!isOwnTransfer && isTransfer && !destinationAccount) {
    try {
      await validateDestination();
    } catch (error) {
      return persistentAlert(
        "Cuenta destino no válida",
        error.message,
        "warning",
      );
    }
  }
  const destination = isOwnTransfer
    ? selectedOwnDestination()
    : destinationAccount;
  if (isTransfer && (!destination || destination.id === account.id))
    return persistentAlert(
      "Cuenta destino no válida",
      "Ingresa una cuenta existente de otra persona.",
      "warning",
    );
  const operationName = isWithdrawal
    ? "retiro"
    : isTransfer
      ? "transferencia"
      : "depósito";
  const confirmation = await Swal.fire({
    title: `¿Confirmar ${operationName}?`,
    html: `<b>${currency.format(amount)} COP</b><br>Cuenta origen terminada en ${account.number.slice(-4)}`,
    icon: "question",
    timer: null,
    showCancelButton: true,
    showConfirmButton: true,
    confirmButtonText: `Sí, ${operationName}`,
    cancelButtonText: "Cancelar",
    allowOutsideClick: false,
    allowEscapeKey: false,
    didOpen: () => Swal.stopTimer(),
    confirmButtonColor: "#2C2A29",
  });
  if (!confirmation.isConfirmed) return;
  const submit = document.querySelector("#confirmar-transferencia");
  submit.disabled = true;
  try {
    const result = isWithdrawal
      ? await createWithdrawal({
        accountId: account.id,
        amount,
        description: descriptionInput.value,
      })
      : isTransfer
        ? isOwnTransfer
          ? await createOwnTransfer({
            sourceAccountId: account.id,
            destinationAccountId: destination.id,
            amount,
            description: descriptionInput.value,
          })
          : await createThirdPartyTransfer({
            sourceAccount: account,
            destinationAccount: destination,
            amount,
            description: descriptionInput.value,
          })
        : await createDeposit({
          account,
          amount,
          description: descriptionInput.value,
        });
    const transaction = result.transaction || {
      ...result,
      accountId: result.accountId ?? account.id,
      type: result.type || operationType,
      amount: result.amount ?? amount,
      date: result.date || new Date().toISOString(),
      targetAccount: result.targetAccount ?? destination?.number ?? null,
    };
    if (result.accounts) {
      accounts = accounts.map(
        (item) =>
          result.accounts.find((updated) => updated.id === item.id) || item,
      );
    } else if (result.account) {
      accounts = accounts.map((item) =>
        item.id === result.account.id ? result.account : item,
      );
    } else if (isOwnTransfer) {
      accounts = accounts.map((item) => {
        if (String(item.id) === String(account.id)) {
          return { ...item, balance: Number(item.balance) - amount };
        }
        if (String(item.id) === String(destination.id)) {
          return { ...item, balance: Number(item.balance) + amount };
        }
        return item;
      });
    } else {
      throw new Error("El servidor guardó la operación, pero devolvió una respuesta inesperada.");
    }
    renderAccounts();
    const sourceBalance = accounts.find(
      (item) => String(item.id) === String(account.id),
    )?.balance ?? 0;
    await Swal.fire({
      title: "Operación exitosa",
      html: receiptHtml(transaction, account, destination, sourceBalance),
      icon: "success",
      timer: null,
      showConfirmButton: true,
      confirmButtonText: "Listo",
      allowOutsideClick: false,
      allowEscapeKey: false,
      didOpen: () => Swal.stopTimer(),
      confirmButtonColor: "#2C2A29",
    });
  } catch (error) {
    console.error("Error al procesar la operación:", error);
    await persistentAlert(
      "No fue posible completar la operación",
      error.message,
      "error",
    );
  } finally {
    submit.disabled = false;
  }
});

loadUsers();
if (operationType) applyOperation(operationType);

// Permite que las cuentas creadas desde el módulo de cuentas aparezcan aquí sin recargar la página.
window.setInterval(() => loadAccounts(false), 5000);
window.addEventListener("focus", () => loadAccounts(false));
