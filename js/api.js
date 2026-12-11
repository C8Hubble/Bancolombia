import { API_URL } from "./config.js";

export async function getAccountsByUser(userId) {
    const res = await fetch(`${API_URL}/accounts?userId=${userId}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    return res.json();
}

export async function createDeposit({ accountId, amount, description, targetAccount, recipientName }) {
    const res = await fetch(`${API_URL}/deposits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, amount, description, targetAccount, recipientName })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "No se pudo registrar el depósito");
    return data;
}

