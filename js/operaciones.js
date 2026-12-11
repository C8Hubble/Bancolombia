import { getAccountsByUser, createDeposit } from "./api.js";

const sessionUserId = window.BANK_SESSION?.userId || localStorage.getItem("bankUserId") || "";
const currency = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const accountSelect = document.querySelector("#cuenta-origen");
const form = document.querySelector("#form-transferencia");
const amountInput = document.querySelector("#valor-transferencia");
const descriptionInput = document.querySelector("#descripcion-transferencia");
const summaryTotal = document.querySelector("#resumen-total");
let accounts = [];

function amountValue() { return Number(amountInput.value.replace(/[^\d]/g, "")); }
function selectedAccount() { return accounts.find((account) => String(account.id) === accountSelect.value); }
function updateSummary() {
    const account = selectedAccount();
    const amount = amountValue();
    document.querySelector("#resumen-origen").textContent = account ? `Ahorros **** ${account.number.slice(-4)}` : "Sin cuenta";
    document.querySelector("#resumen-saldo").textContent = account ? `${currency.format(account.balance)} COP` : "Sin cuenta";
    summaryTotal.textContent = account ? `${currency.format(account.balance + amount)} COP` : currency.format(amount);
}
function renderAccounts() {
    const selectedId = accountSelect.value;
    accountSelect.innerHTML = accounts.map((account) => `<option value="${account.id}">Cuenta de ahorros **** ${account.number.slice(-4)} — ${currency.format(account.balance)} COP</option>`).join("");
    if (accounts.some((account) => String(account.id) === selectedId)) accountSelect.value = selectedId;
    updateSummary();
}
function formatAmount() {
    const value = amountValue();
    amountInput.value = value ? value.toLocaleString("es-CO") : "";
    updateSummary();
}
async function loadAccounts(showError = true) {
    try {
        accounts = await getAccountsByUser(sessionUserId);
        renderAccounts();
    } catch (error) {
        accountSelect.innerHTML = "<option value=\"\">No se pudieron cargar las cuentas</option>";
        if (showError) await Swal.fire("Error de conexión", "Inicia el backend con npm run dev para cargar tus cuentas.", "error");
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

document.querySelector("#operacion-depositar").addEventListener("click", () => {
    document.querySelector("#operacion-depositar").setAttribute("aria-pressed", "true");
    document.querySelector("#label-cuenta").textContent = "Cuenta para recibir el depósito";
    document.querySelector("#label-valor").textContent = "Valor a depositar (COP)";
    document.querySelector("#confirmar-transferencia span").textContent = "Confirmar depósito";
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await loadAccounts(false);
    const account = selectedAccount();
    const amount = amountValue();
    if (!account) return Swal.fire("Cuenta no disponible", "Espera a que se cargue tu cuenta origen o verifica que el backend esté iniciado.", "warning");
    if (amount <= 0) return Swal.fire("Revisa el monto", "Ingresa un valor numérico mayor que cero.", "warning");
    const confirmation = await Swal.fire({ title: "¿Confirmar depósito?", html: `<b>${currency.format(amount)} COP</b><br>Cuenta propia terminada en ${account.number.slice(-4)}`, icon: "question", showCancelButton: true, confirmButtonText: "Sí, depositar", cancelButtonText: "Cancelar", confirmButtonColor: "#2C2A29" });
    if (!confirmation.isConfirmed) return;
    const submit = document.querySelector("#confirmar-transferencia");
    submit.disabled = true;
    try {
        const result = await createDeposit({ accountId: account.id, amount, description: descriptionInput.value });
        accounts = accounts.map((item) => item.id === result.account.id ? result.account : item);
        renderAccounts();
        await Swal.fire({ title: "Depósito exitoso", html: `<p>Tu saldo ahora es <b>${currency.format(result.account.balance)} COP</b>.</p><small>Comprobante: ${result.transaction.id} · ${new Date(result.transaction.date).toLocaleString("es-CO")}</small>`, icon: "success", confirmButtonText: "Listo", confirmButtonColor: "#2C2A29" });
    } catch (error) {
        await Swal.fire("No fue posible completar la operación", error.message, "error");
    } finally {
        submit.disabled = false;
    }
});

loadAccounts();

// Permite que las cuentas creadas desde el módulo de cuentas aparezcan aquí sin recargar la página.
window.setInterval(() => loadAccounts(false), 5000);
window.addEventListener("focus", () => loadAccounts(false));
