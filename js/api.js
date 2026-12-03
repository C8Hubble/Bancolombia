import { API_URL } from "./config.js";

export async function getAccountsByUser(userId) {
    const res = await fetch(`${API_URL}/accounts?userId=${userId}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    return res.json();
}

