import { API_URL } from "./config.js";

export async function getUsers() {
    const res = await fetch(`${API_URL}/users`);
    if (!res.ok) throw new Error("No se pudieron cargar los usuarios");
    return res.json();
}

export async function getAccountsByUser(userId) {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    const res = await fetch(`${API_URL}/accounts${query}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    return res.json();
}

export async function getAccountByNumber(number) {
    const res = await fetch(`${API_URL}/accounts?number=${encodeURIComponent(number)}`);
    if (!res.ok) throw new Error("No se pudo buscar la cuenta destinataria");
    const accounts = await res.json();
    return accounts[0] || null;
}

export async function createDeposit({ accountId, amount, description }) {
    const res = await fetch(`${API_URL}/deposits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, amount, description })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo registrar el depósito");
    return data;
}

export async function createWithdrawal({ accountId, amount, description }) {
    const res = await fetch(`${API_URL}/withdrawals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, amount, description })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo registrar el retiro");
    return data;
}

export async function createThirdPartyTransfer({ sourceAccountId, destinationAccountNumber, amount, description }) {
    const res = await fetch(`${API_URL}/third-party-transfers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceAccountId, destinationAccountNumber, amount, description })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo registrar la transferencia");
    return data;
}

export async function createOwnTransfer({ sourceAccountId, destinationAccountId, amount, description }) {
    const res = await fetch(`${API_URL}/transfers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceAccountId, destinationAccountId, amount, description })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo registrar la transferencia");
    return data;
}

