import { getAccountsByUser, createDeposit } from "./api.js";

const USER_ID = Number(window.BANK_SESSION?.userId || localStorage.getItem("bankUserId") || 1);
const currency = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const accountSelect = document.querySelector("#cuenta-origen");
const form = document.querySelector("#form-transferencia");
const amountInput = document.querySelector("#valor-transferencia");
const descriptionInput = document.querySelector("#descripcion-transferencia");
const summaryTotal = document.querySelector("#resumen-total");
const recipientInput = document.querySelector("#cuenta-destino");
let accounts = [];

function amountValue() { return Number(amountInput.value.replace(/[^\d]/g, "")); }
function selectedAccount() { return accounts.find((account) => String(account.id) === accountSelect.value); }
function selectedRecipient() {
    const active = document.querySelector("#legend-destinatario ~ div .choice[aria-pressed=\"true\"]");
    return { name: active?.textContent.replace(/\s+·.*$/, "").trim() || "Otra cuenta", account: recipientInput.value.trim() };
}
function updateSummary() {
    const account = selectedAccount();
    const recipient = selectedRecipient();
    const amount = amountValue();
    document.querySelector("#resumen-origen").textContent = account ? `Cuenta de ahorros **** ${account.number.slice(-4)}` : "Sin cuenta";
    document.querySelector("#resumen-destino").textContent = `${recipient.name} · **** ${recipient.account.slice(-4)}`;
    summaryTotal.textContent = `${currency.format(amount)} COP`;
}
function renderAccounts() {
    accountSelect.innerHTML = accounts.map((account) => `<option value="${account.id}">Cuenta de ahorros **** ${account.number.slice(-4)} — ${currency.format(account.balance)} COP</option>`).join("");
    updateSummary();
}
function formatAmount() {
    const value = amountValue();
    amountInput.value = value ? value.toLocaleString("es-CO") : "";
    updateSummary();
}
async function loadAccounts() {
    try {
        accounts = await getAccountsByUser(USER_ID);
        renderAccounts();
    } catch (error) {
        accountSelect.innerHTML = "<option value=\"\">No se pudieron cargar las cuentas</option>";
        await Swal.fire("Error de conexión", "Inicia el backend con npm run dev para cargar tus cuentas.", "error");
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
recipientInput.addEventListener("input", updateSummary);
document.querySelectorAll("#legend-destinatario ~ div .choice").forEach((button) => button.addEventListener("click", () => {
    document.querySelectorAll("#legend-destinatario ~ div .choice").forEach((item) => item.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", "true");
    if (button.dataset.cuenta) recipientInput.value = button.dataset.cuenta;
    updateSummary();
}));

document.querySelector("#operacion-depositar").addEventListener("click", () => {
    document.querySelector("#operacion-depositar").setAttribute("aria-pressed", "true");
    document.querySelector("#operacion-transferir").setAttribute("aria-pressed", "false");
    document.querySelector("#label-cuenta").textContent = "Cuenta para recibir el depósito";
    document.querySelector("#label-valor").textContent = "Valor a depositar (COP)";
    document.querySelector("#confirmar-transferencia span").textContent = "Confirmar depósito";
});
document.querySelector("#operacion-transferir").addEventListener("click", () => {
    document.querySelector("#operacion-transferir").setAttribute("aria-pressed", "true");
    document.querySelector("#operacion-depositar").setAttribute("aria-pressed", "false");
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const account = selectedAccount();
    const amount = amountValue();
    if (!account) return Swal.fire("Cuenta no disponible", "Espera a que se cargue tu cuenta origen o verifica que el backend esté iniciado.", "warning");
    if (amount <= 0) return Swal.fire("Revisa el monto", "Ingresa un valor numérico mayor que cero.", "warning");
    const confirmation = await Swal.fire({ title: "¿Confirmar depósito?", html: `<b>${currency.format(amount)} COP</b><br>Cuenta terminada en ${account.number.slice(-4)}`, icon: "question", showCancelButton: true, confirmButtonText: "Sí, depositar", cancelButtonText: "Cancelar", confirmButtonColor: "#2C2A29" });
    if (!confirmation.isConfirmed) return;
    const submit = document.querySelector("#confirmar-transferencia");
    submit.disabled = true;
    try {
        const recipient = selectedRecipient();
        const result = await createDeposit({ accountId: account.id, amount, description: descriptionInput.value, targetAccount: recipient.account, recipientName: recipient.name });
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
