import { getAccountsByUser, createDeposit, createWithdrawal, createOwnTransfer } from "./api.js";

const sessionUserId = window.BANK_SESSION?.userId || localStorage.getItem("bankUserId") || "";
const currency = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const accountSelect = document.querySelector("#cuenta-origen");
const destinationSelect = document.querySelector("#cuenta-destino");
const destinationField = document.querySelector("#campo-cuenta-destino");
const form = document.querySelector("#form-transferencia");
const amountInput = document.querySelector("#valor-transferencia");
const descriptionInput = document.querySelector("#descripcion-transferencia");
const summaryTotal = document.querySelector("#resumen-total");
const transferButton = document.querySelector("#operacion-transferir-propias");
let operationType = sessionStorage.getItem("operationType") || null;
let accounts = [];

const persistentAlert = (title, text, icon) => Swal.fire({
    title,
    text,
    icon,
    timer: null,
    showConfirmButton: true,
    confirmButtonText: "Aceptar",
    allowOutsideClick: false,
    allowEscapeKey: false,
    didOpen: () => Swal.stopTimer(),
    confirmButtonColor: "#2C2A29"
});

function amountValue() { return Number(amountInput.value.replace(/[^\d]/g, "")); }
function selectedAccount() { return accounts.find((account) => String(account.id) === accountSelect.value); }
function selectedDestination() { return accounts.find((account) => String(account.id) === destinationSelect.value); }
function updateSummary() {
    const account = selectedAccount();
    const destination = selectedDestination();
    const amount = amountValue();
    document.querySelector("#resumen-origen").textContent = account ? `Ahorros **** ${account.number.slice(-4)}` : "Sin cuenta";
    document.querySelector("#resumen-saldo").textContent = account ? `${currency.format(account.balance)} COP` : "Sin cuenta";
    const isTransfer = operationType === "transfer";
    document.querySelector("#resumen-destino-label").hidden = !isTransfer;
    document.querySelector("#resumen-destino").hidden = !isTransfer;
    document.querySelector("#resumen-destino").textContent = destination ? `Ahorros **** ${destination.number.slice(-4)}` : "Selecciona una cuenta";
    const decreasesBalance = operationType === "withdrawal" || operationType === "transfer";
    const finalBalance = decreasesBalance ? account?.balance - amount : account?.balance + amount;
    summaryTotal.textContent = account && operationType ? `${currency.format(finalBalance)} COP` : "Selecciona una operación";
}
function renderAccounts() {
    const selectedId = accountSelect.value;
    const selectedDestinationId = destinationSelect.value;
    const options = accounts.map((account) => `<option value="${account.id}">Cuenta de ahorros **** ${account.number.slice(-4)} — ${currency.format(account.balance)} COP</option>`).join("");
    accountSelect.innerHTML = accounts.map((account) => `<option value="${account.id}">Cuenta de ahorros **** ${account.number.slice(-4)} — ${currency.format(account.balance)} COP</option>`).join("");
    destinationSelect.innerHTML = options;
    if (accounts.some((account) => String(account.id) === selectedId)) accountSelect.value = selectedId;
    if (accounts.some((account) => String(account.id) === selectedDestinationId)) destinationSelect.value = selectedDestinationId;
    if (destinationSelect.value === accountSelect.value) {
        const other = accounts.find((account) => String(account.id) !== accountSelect.value);
        if (other) destinationSelect.value = String(other.id);
    }
    updateSummary();
}
function formatAmount() {
    const value = amountValue();
    amountInput.value = value ? value.toLocaleString("es-CO") : "";
    updateSummary();
}
function resetSuggestedAmount() {
    document.querySelectorAll("[data-monto]").forEach((item) => item.setAttribute("aria-pressed", "false"));
    amountInput.value = "";
    updateSummary();
}
function applyOperation(type, resetAmount = false) {
    operationType = type;
    sessionStorage.setItem("operationType", type);
    const isWithdrawal = type === "withdrawal";
    const isTransfer = type === "transfer";
    document.querySelector("#operacion-depositar").setAttribute("aria-pressed", String(!isWithdrawal && !isTransfer));
    document.querySelector("#operacion-retirar").setAttribute("aria-pressed", String(isWithdrawal));
    transferButton.setAttribute("aria-pressed", String(isTransfer));
    destinationField.hidden = !isTransfer;
    document.querySelector("#label-cuenta").textContent = isWithdrawal ? "Cuenta para retirar el dinero" : isTransfer ? "Cuenta origen" : "Cuenta para recibir el depósito";
    document.querySelector("#label-valor").textContent = isWithdrawal ? "Valor a retirar (COP)" : isTransfer ? "Valor a transferir (COP)" : "Valor a depositar (COP)";
    document.querySelector("#confirmar-transferencia span").textContent = isWithdrawal ? "Confirmar retiro" : isTransfer ? "Confirmar transferencia" : "Confirmar depósito";
    document.querySelector("#label-saldo-final").textContent = isWithdrawal ? "Saldo después del retiro" : isTransfer ? "Saldo origen después de transferir" : "Saldo después del depósito";
    if (resetAmount) resetSuggestedAmount();
}
async function loadAccounts(showError = true) {
    if (Swal.isVisible()) return;
    try {
        accounts = await getAccountsByUser(sessionUserId);
        renderAccounts();
    } catch (error) {
        accountSelect.innerHTML = "<option value=\"\">No se pudieron cargar las cuentas</option>";
        if (showError) await persistentAlert("Error de conexión", "Inicia el backend con npm run dev para cargar tus cuentas.", "error");
    }
}

document.querySelectorAll("[data-monto]").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("[data-monto]").forEach((item) => item.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", "true");
    amountInput.value = Number(button.dataset.monto).toLocaleString("es-CO");
    updateSummary();
}));
amountInput.addEventListener("input", formatAmount);
accountSelect.addEventListener("change", updateSummary);
destinationSelect.addEventListener("change", updateSummary);

document.querySelector("#operacion-depositar").addEventListener("click", () => {
    applyOperation("deposit", true);
});

document.querySelector("#operacion-retirar").addEventListener("click", () => {
    applyOperation("withdrawal", true);
});
transferButton.addEventListener("click", () => applyOperation("transfer", true));

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!operationType) return persistentAlert("Selecciona una operación", "Elige depósito o retiro para continuar.", "info");
    await loadAccounts(false);
    const account = selectedAccount();
    const destination = selectedDestination();
    const amount = amountValue();
    if (!account) return persistentAlert("Cuenta no disponible", "Espera a que se cargue tu cuenta origen o verifica que el backend esté iniciado.", "warning");
    if (amount <= 0) return persistentAlert("Revisa el monto", "Ingresa un valor numérico mayor que cero.", "warning");
    const isWithdrawal = operationType === "withdrawal";
    const isTransfer = operationType === "transfer";
    if (isTransfer && (!destination || destination.id === account.id)) return persistentAlert("Cuenta destino no válida", "Selecciona otra cuenta propia como destino.", "warning");
    const operationName = isWithdrawal ? "retiro" : isTransfer ? "transferencia" : "depósito";
    const confirmation = await Swal.fire({ title: `¿Confirmar ${operationName}?`, html: `<b>${currency.format(amount)} COP</b><br>Cuenta propia terminada en ${account.number.slice(-4)}`, icon: "question", timer: null, showCancelButton: true, showConfirmButton: true, confirmButtonText: `Sí, ${operationName}`, cancelButtonText: "Cancelar", allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.stopTimer(), confirmButtonColor: "#2C2A29" });
    if (!confirmation.isConfirmed) return;
    const submit = document.querySelector("#confirmar-transferencia");
    submit.disabled = true;
    try {
        const result = isWithdrawal
            ? await createWithdrawal({ accountId: account.id, amount, description: descriptionInput.value })
            : isTransfer
                ? await createOwnTransfer({ sourceAccountId: account.id, destinationAccountId: destination.id, amount, description: descriptionInput.value })
                : await createDeposit({ accountId: account.id, amount, description: descriptionInput.value });
        accounts = result.accounts
            ? accounts.map((item) => result.accounts.find((updated) => updated.id === item.id) || item)
            : accounts.map((item) => item.id === result.account.id ? result.account : item);
        renderAccounts();
        const sourceBalance = result.account?.balance ?? result.accounts?.find((item) => item.id === account.id)?.balance ?? 0;
        await Swal.fire({ title: `${isWithdrawal ? "Retiro" : isTransfer ? "Transferencia" : "Depósito"} exitoso`, html: `<p>Tu saldo origen ahora es <b>${currency.format(sourceBalance)} COP</b>.</p><small>Comprobante: ${result.transaction.id} · ${new Date(result.transaction.date).toLocaleString("es-CO")}</small>`, icon: "success", timer: null, showConfirmButton: true, confirmButtonText: "Listo", allowOutsideClick: false, allowEscapeKey: false, didOpen: () => Swal.stopTimer(), confirmButtonColor: "#2C2A29" });
    } catch (error) {
        await persistentAlert("No fue posible completar la operación", error.message, "error");
    } finally {
        submit.disabled = false;
    }
});

loadAccounts();
if (operationType) applyOperation(operationType);

// Permite que las cuentas creadas desde el módulo de cuentas aparezcan aquí sin recargar la página.
window.setInterval(() => loadAccounts(false), 5000);
window.addEventListener("focus", () => loadAccounts(false));
