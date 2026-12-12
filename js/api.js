import { API_URL } from "./config.js";

export async function getUsers() {
    const res = await fetch(`${API_URL}/users`);

    if (!res.ok) {
        throw new Error("No se pudieron cargar los usuarios");
    }

    return res.json();
}

export async function patchUser(userId, partialData) {
    const res = await fetch(`${API_URL}/users/${userId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(partialData)
    });

    if (!res.ok) {
        throw new Error("No se pudo actualizar el usuario");
    }

    return res.json();
}

export async function updateUser(userId, updatedUser) {
    const res = await fetch(`${API_URL}/users/${userId}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(updatedUser)
    });

    if (!res.ok) {
        throw new Error("No se pudieron actualizar los datos del usuario");
    }

    return res.json();
}

export async function getAccounts() {
    const res = await fetch(`${API_URL}/accounts`);

    if (!res.ok) {
        throw new Error("No se pudieron cargar las cuentas");
    }

    return res.json();
}


export async function getAccountsByUser(userId) {
    const res = await fetch(`${API_URL}/accounts?userId=${userId}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    return res.json();
}

export async function getTransactions() {
    const res = await fetch(`${API_URL}/transactions`);

    if (!res.ok) {
        throw new Error("No se pudieron cargar las transacciones");
    }

    return res.json();
}


export async function getTransactionsByAccount(accountId) {
    const res = await fetch(`${API_URL}/transactions?accountId=${accountId}`)

    if (!res.ok) {
        throw new Error("No se pudieron cargar los movimientos");
    }

    return res.json();

}

