import { API_URL } from "./config.js";

const isOwnedBy = (userId) => (account) => String(account.userId) === String(userId);

export async function login(email, password) {
    const res = await fetch(
        `${API_URL}/users?email=${encodeURIComponent(email)}`
    );
    if (!res.ok) {
        throw new Error("No se pudo conectar con el servidor");
    }
    const usuarios = await res.json();
    // Validar correo y contraseña
    const usuarioValido = usuarios.find(
        (u) => u.email === email && u.password === password
    );
    if (!usuarioValido) {
        throw new Error("Correo o contraseña incorrectos");
    }
    // Retornar información del usuario
    return {
        id: usuarioValido.id,
        name: usuarioValido.name,
        email: usuarioValido.email
    };
}

export async function registrar(nuevoUsuario) {
    const respuestaUsuario = await fetch(`${API_URL}/users`)
    if (!respuestaUsuario.ok) {
        throw new Error("No se pudo conectar con el servidor");
    }
    const usuarios = await respuestaUsuario.json();
    const documentoExiste = usuarios.some(
        (u) => u.document === nuevoUsuario.document
    );
    if (documentoExiste) {
        throw new Error("Este número de documento ya se encuentra registrado");
    }
    const respuestaRegistro = await fetch(`${API_URL}/users`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(nuevoUsuario)
    });
    const data = await respuestaRegistro.json();

    if (!respuestaRegistro.ok) {
        throw new Error(data.message || "Error al registrar usuario");
    }
    return data
}

// Solo devuelve cuentas del usuario indicado. Sin usuario no consulta nada: pedir /accounts
// sin filtro traería las cuentas de todos los clientes.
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


export async function getOwnedAccountsByUser(userId) {
    if (!userId) throw new Error("Se requiere el usuario de la sesión para consultar sus cuentas");
    const res = await fetch(`${API_URL}/accounts?userId=${encodeURIComponent(userId)}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    const accounts = await res.json();
    // Defensa en el cliente: si el backend ignora el filtro, se descartan las cuentas ajenas.
    return Array.isArray(accounts) ? accounts.filter(isOwnedBy(userId)) : [];
}

// Últimos movimientos de una cuenta, del más reciente al más antiguo. El orden y el límite se aplican
// aquí para no depender de que el backend soporte _sort o paginación.
export async function getLatestTransactions(accountId, limit = 3) {
    if (accountId === undefined || accountId === null || accountId === "") {
        throw new Error("Se requiere la cuenta para consultar sus movimientos");
    }
    const res = await fetch(`${API_URL}/transactions?accountId=${encodeURIComponent(accountId)}`);
    if (!res.ok) throw new Error("No se pudieron cargar los movimientos");
    const transactions = await res.json();
    if (!Array.isArray(transactions)) return [];
    return transactions
        .filter((transaction) => String(transaction.accountId) === String(accountId))
        .sort((a, b) => (new Date(b.date) - new Date(a.date)) || (Number(b.id) - Number(a.id)) || 0)
        .slice(0, limit);
}

// _where envía el número como texto: con ?number=... json-server lo convierte a número y nunca coincide.
export async function isAccountNumberTaken(number) {
    const where = encodeURIComponent(JSON.stringify({ number: { eq: number } }));
    const res = await fetch(`${API_URL}/accounts?_where=${where}`);
    if (!res.ok) throw new Error("No se pudo validar el número de cuenta");
    const accounts = await res.json();
    return Array.isArray(accounts) && accounts.some((account) => String(account.number) === number);
}

export async function createAccount(account) {
    const res = await fetch(`${API_URL}/accounts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(account),
    });
    if (!res.ok) throw new Error("El servidor no pudo abrir la cuenta");
    return res.json();
}

// Cambia el estado de una cuenta del usuario (bloquear, desbloquear o eliminar). El llamador debe
// haber verificado antes que la cuenta es del usuario de la sesión; aquí se valida también la respuesta.
export async function updateAccountStatus(accountId, userId, changes) {
    if (!accountId || !userId) throw new Error("Se requieren la cuenta y el usuario de la sesión");
    const res = await fetch(`${API_URL}/accounts/${encodeURIComponent(accountId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
    });
    if (!res.ok) throw new Error("El servidor no pudo actualizar la cuenta");
    const account = await res.json();
    if (String(account?.id) !== String(accountId) || String(account?.userId) !== String(userId)) {
        throw new Error("La respuesta del servidor no corresponde a tu cuenta");
    }
    return account;
}

export async function getUserById(userId) {
    if (!userId) throw new Error("Se requiere el usuario de la sesión");
    const res = await fetch(`${API_URL}/users/${encodeURIComponent(userId)}`);
    if (!res.ok) throw new Error("No se pudo cargar el cliente");
    const { password, ...user } = await res.json();
    if (String(user.id) !== String(userId)) throw new Error("El cliente recibido no corresponde a la sesión");
    return user;
}


export async function getAccountsByUser(userId) {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    const res = await fetch(`${API_URL}/accounts${query}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    return res.json();
}

export async function getAccountByNumber(number) {
    const res = await fetch(
        `${API_URL}/accounts?number=${encodeURIComponent(number)}`,
    );
    if (!res.ok) throw new Error("No se pudo buscar la cuenta destinataria");
    const accounts = await res.json();
    return accounts[0] || null;
}

async function postTransaction(transaction, errorMessage) {
    const res = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(transaction),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || errorMessage);
    return data;
}

async function deleteTransaction(transactionId) {
    const res = await fetch(`${API_URL}/transactions/${encodeURIComponent(transactionId)}`, {
        method: "DELETE",
    });
    if (!res.ok) throw new Error("No se pudo revertir el movimiento incompleto.");
}

export async function createDeposit({ account, amount, description }) {
    const value = Number(amount);
    if (!account?.id || !Number.isFinite(value) || value <= 0) {
        throw new Error("La cuenta y un monto mayor que cero son requeridos.");
    }
    if (account.status !== "active") {
        throw new Error("La cuenta no está activa.");
    }
    const balance = Number(account.balance);
    if (!Number.isFinite(balance)) {
        throw new Error("No se pudo determinar el saldo de la cuenta.");
    }

    const transaction = await postTransaction(
        {
            accountId: account.id,
            type: "deposit",
            amount: value,
            description: description?.trim() || "Depósito a cuenta propia",
            targetAccount: null,
            recipientName: null,
            balanceAfter: balance + value,
            date: new Date().toISOString(),
        },
        "No se pudo registrar el depósito",
    );

    return {
        account: { ...account, balance: transaction.balanceAfter },
        transaction,
    };
}

export async function createWithdrawal({ accountId, amount, description }) {
    const res = await fetch(`${API_URL}/withdrawals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, amount, description }),
    });
    const data = await res.json();
    if (!res.ok)
        throw new Error(data.message || "No se pudo registrar el retiro");
    return data;
}

export async function createThirdPartyTransfer({
    sourceAccount,
    destinationAccount,
    amount,
    description,
}) {
    const value = Number(amount);
    if (
        !sourceAccount?.id ||
        !destinationAccount?.id ||
        String(sourceAccount.id) === String(destinationAccount.id)
    ) {
        throw new Error("Las cuentas origen y destino no son válidas.");
    }
    if (String(sourceAccount.userId) === String(destinationAccount.userId)) {
        throw new Error("La cuenta destinataria pertenece al mismo usuario.");
    }
    if (sourceAccount.status !== "active" || destinationAccount.status !== "active") {
        throw new Error("Las cuentas deben estar activas.");
    }
    if (!Number.isFinite(value) || value <= 0) {
        throw new Error("El monto debe ser mayor que cero.");
    }

    const sourceBalance = Number(sourceAccount.balance);
    if (!Number.isFinite(sourceBalance) || value > sourceBalance) {
        throw new Error("Saldo insuficiente en la cuenta origen.");
    }

    const latestDestinationTransactions = await getLatestTransactions(destinationAccount.id, 1);
    const destinationBalance = Number(
        latestDestinationTransactions[0]?.balanceAfter ?? destinationAccount.balance,
    );
    if (!Number.isFinite(destinationBalance)) {
        throw new Error("No se pudo determinar el saldo de la cuenta destinataria.");
    }

    const date = new Date().toISOString();
    const sourceTransaction = await postTransaction(
        {
            accountId: sourceAccount.id,
            type: "transfer",
            amount: value,
            description: description?.trim() || "Transferencia a terceros",
            targetAccount: destinationAccount.number,
            recipientName: null,
            balanceAfter: sourceBalance - value,
            date,
        },
        "No se pudo registrar la transferencia",
    );
    let destinationTransaction;
    try {
        destinationTransaction = await postTransaction(
            {
                accountId: destinationAccount.id,
                type: "deposit",
                amount: value,
                description: "Transferencia recibida",
                targetAccount: null,
                recipientName: null,
                balanceAfter: destinationBalance + value,
                date,
            },
            "No se pudo registrar el abono a la cuenta destinataria",
        );
    } catch (error) {
        try {
            await deleteTransaction(sourceTransaction.id);
        } catch (rollbackError) {
            throw new Error(
                `${error.message} No se pudo revertir el débito registrado: ${rollbackError.message}`,
            );
        }
        throw error;
    }

    return {
        accounts: [
            { ...sourceAccount, balance: sourceTransaction.balanceAfter },
            { ...destinationAccount, balance: destinationTransaction.balanceAfter },
        ],
        transaction: sourceTransaction,
    };
}

export async function createOwnTransfer({
    sourceAccountId,
    destinationAccountId,
    amount,
    description,
}) {
    const res = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            sourceAccountId,
            destinationAccountId,
            amount,
            description,
            date: new Date().toISOString(),
        }),
    });
    const data = await res.json();
    if (!res.ok)
        throw new Error(data.message || "No se pudo registrar la transferencia");
    return data;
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

