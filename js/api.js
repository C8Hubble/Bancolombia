import { API_URL } from "./config.js";

const isOwnedBy = (userId) => (account) => String(account.userId) === String(userId);

// Solo devuelve cuentas del usuario indicado. Sin usuario no consulta nada: pedir /accounts
// sin filtro traería las cuentas de todos los clientes.
export async function getAccountsByUser(userId) {
    if (!userId) throw new Error("Se requiere el usuario de la sesión para consultar sus cuentas");
    const res = await fetch(`${API_URL}/accounts?userId=${encodeURIComponent(userId)}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    const accounts = await res.json();
    // Defensa en el cliente: si el backend ignora el filtro, se descartan las cuentas ajenas.
    return Array.isArray(accounts) ? accounts.filter(isOwnedBy(userId)) : [];
}

export async function getUserById(userId) {
    if (!userId) throw new Error("Se requiere el usuario de la sesión");
    const res = await fetch(`${API_URL}/users/${encodeURIComponent(userId)}`);
    if (!res.ok) throw new Error("No se pudo cargar el cliente");
    const { password, ...user } = await res.json();
    if (String(user.id) !== String(userId)) throw new Error("El cliente recibido no corresponde a la sesión");
    return user;
}
