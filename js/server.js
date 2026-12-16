import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const databasePath = join(root, "db.json");
const port = Number(process.env.PORT || 3000);
const mimeTypes = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
};

async function readDatabase() {
  return JSON.parse(await readFile(databasePath, "utf8"));
}
async function saveDatabase(database) {
  await writeFile(databasePath, `${JSON.stringify(database, null, 2)}\n`);
}
function send(response, status, body, headers = {}) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    ...headers,
  });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}
function normalizeAccountNumber(value) {
  return String(value ?? "").replace(/\D/g, "");
}
function receiptId(transactionId) {
  return `CMP-${new Date().getTime()}-${transactionId}`;
}
function receiptData({
  id,
  operation,
  date,
  account,
  amount,
  sourceAccount,
  destinationAccount,
  balanceAfter,
}) {
  return {
    id,
    operation,
    date,
    accountId: account.id,
    amount,
    sourceAccount: sourceAccount ?? null,
    destinationAccount: destinationAccount ?? null,
    balanceAfter,
  };
}
async function bodyOf(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body ? JSON.parse(body) : {};
}

async function handleApi(request, response, url) {
  const database = await readDatabase();
  const resource = url.pathname.split("/").filter(Boolean)[0];
  if (request.method === "POST" && resource === "users") {
    const input = await bodyOf(request);
    const name = String(input.name ?? "").trim();
    const document = String(input.document ?? "").trim();
    const birthDate = String(input.birthDate ?? "").trim();
    const email = String(input.email ?? "").trim().toLowerCase();
    const phone = String(input.phone ?? "").trim();
    const password = String(input.password ?? "");
    if (
      !name ||
      !document ||
      !birthDate ||
      !email ||
      !phone ||
      !/^\d{4}$/.test(password)
    )
      return send(response, 400, {
        message: "Completa los datos requeridos y usa una contraseña de 4 dígitos.",
      });
    if (
      database.users.some(
        (user) =>
          String(user.email ?? "").trim().toLowerCase() === email ||
          String(user.document ?? "").trim() === document,
      )
    )
      return send(response, 409, {
        message: "Ya existe un usuario con ese correo o documento.",
      });
    const nextId =
      Math.max(0, ...database.users.map((user) => Number(user.id) || 0)) + 1;
    const user = {
      id: nextId,
      name,
      document,
      birthDate,
      email,
      phone,
      password,
      role: "client",
      createdAt: new Date().toISOString(),
    };
    database.users.push(user);
    await saveDatabase(database);
    const { password: _password, ...safeUser } = user;
    return send(response, 201, safeUser);
  }
  if (request.method === "POST" && resource === "login") {
    const input = await bodyOf(request);
    const email = String(input.email ?? "").trim().toLowerCase();
    const password = String(input.password ?? "");
    if (!email || !password)
      return send(response, 400, {
        message: "El correo y la contraseña son obligatorios.",
      });
    const user = database.users.find(
      (item) =>
        String(item.email ?? "").trim().toLowerCase() === email &&
        String(item.password ?? "") === password,
    );
    if (!user)
      return send(response, 401, {
        message: "El correo o la contraseña no son correctos.",
      });
    const { password: _password, ...safeUser } = user;
    return send(response, 200, safeUser);
  }
  if (request.method === "GET" && resource === "users") {
    return send(
      response,
      200,
      database.users.map(({ password, ...user }) => user),
    );
  }
  if (request.method === "GET" && resource === "accounts") {
    const userId = url.searchParams.get("userId");
    const number = url.searchParams.get("number");
    return send(
      response,
      200,
      database.accounts.filter(
        (account) =>
          (!userId || String(account.userId) === userId) &&
          (!number ||
            normalizeAccountNumber(account.number) ===
              normalizeAccountNumber(number)),
      ),
    );
  }
  if (request.method === "GET" && resource === "transactions") {
    const accountId = url.searchParams.get("accountId");
    return send(
      response,
      200,
      database.transactions.filter(
        (transaction) =>
          !accountId || String(transaction.accountId) === accountId,
      ),
    );
  }
  if (request.method === "POST" && resource === "deposits") {
    const input = await bodyOf(request);
    const amount = Number(input.amount);
    const account = database.accounts.find(
      (item) => String(item.id) === String(input.accountId),
    );
    if (!account)
      return send(response, 404, { message: "La cuenta origen no existe." });
    if (account.status !== "active")
      return send(response, 409, {
        message: "La cuenta origen no está activa.",
      });
    if (!Number.isFinite(amount) || amount <= 0)
      return send(response, 400, {
        message: "El monto debe ser mayor que cero.",
      });
    const transaction = {
      id:
        Math.max(0, ...database.transactions.map((item) => Number(item.id))) +
        1,
      accountId: account.id,
      type: "deposit",
      amount,
      description: input.description?.trim() || "Depósito a cuenta propia",
      targetAccount: null,
      recipientName: null,
      balanceAfter: account.balance + amount,
      date: new Date().toISOString(),
    };
    const id = receiptId(transaction.id);
    transaction.receiptId = id;
    transaction.receipt = receiptData({
      id,
      operation: "deposit",
      date: transaction.date,
      account,
      amount,
      destinationAccount: account.number,
      balanceAfter: transaction.balanceAfter,
    });
    account.balance = transaction.balanceAfter;
    database.transactions.push(transaction);
    await saveDatabase(database);
    return send(response, 201, { account, transaction });
  }
  if (request.method === "POST" && resource === "withdrawals") {
    const input = await bodyOf(request);
    const amount = Number(input.amount);
    const account = database.accounts.find(
      (item) => String(item.id) === String(input.accountId),
    );
    if (!account)
      return send(response, 404, { message: "La cuenta no existe." });
    if (account.status !== "active")
      return send(response, 409, { message: "La cuenta no está activa." });
    if (!Number.isFinite(amount) || amount <= 0)
      return send(response, 400, {
        message: "El monto debe ser mayor que cero.",
      });
    if (account.balance < amount)
      return send(response, 409, {
        message: "Saldo insuficiente para realizar el retiro.",
      });
    const transaction = {
      id:
        Math.max(0, ...database.transactions.map((item) => Number(item.id))) +
        1,
      accountId: account.id,
      type: "withdrawal",
      amount: -amount,
      description: input.description?.trim() || "Retiro de cuenta propia",
      targetAccount: null,
      recipientName: null,
      balanceAfter: account.balance - amount,
      date: new Date().toISOString(),
    };
    const id = receiptId(transaction.id);
    transaction.receiptId = id;
    transaction.receipt = receiptData({
      id,
      operation: "withdrawal",
      date: transaction.date,
      account,
      amount,
      sourceAccount: account.number,
      balanceAfter: transaction.balanceAfter,
    });
    account.balance = transaction.balanceAfter;
    database.transactions.push(transaction);
    await saveDatabase(database);
    return send(response, 201, { account, transaction });
  }
  if (request.method === "POST" && resource === "transfers") {
    const input = await bodyOf(request);
    const amount = Number(input.amount);
    const source = database.accounts.find(
      (item) => String(item.id) === String(input.sourceAccountId),
    );
    const destination = database.accounts.find(
      (item) => String(item.id) === String(input.destinationAccountId),
    );
    if (!source || !destination)
      return send(response, 404, {
        message: "La cuenta origen o destino no existe.",
      });
    if (source.id === destination.id)
      return send(response, 400, {
        message: "Las cuentas deben ser diferentes.",
      });
    if (source.userId !== destination.userId)
      return send(response, 403, {
        message: "Solo puedes usar este apartado entre tus propias cuentas.",
      });
    if (source.status !== "active" || destination.status !== "active")
      return send(response, 409, {
        message: "Las cuentas deben estar activas.",
      });
    if (!Number.isFinite(amount) || amount <= 0)
      return send(response, 400, {
        message: "El monto debe ser mayor que cero.",
      });
    if (amount > Number(source.balance) || Number(source.balance) - amount < 0)
      return send(response, 409, {
        message:
          "Saldo insuficiente en la cuenta origen. La operación no puede dejar saldo negativo.",
      });
    const nextId =
      Math.max(0, ...database.transactions.map((item) => Number(item.id))) + 1;
    const date = new Date().toISOString();
    const id = receiptId(nextId);
    const sourceTransaction = {
      id: nextId,
      accountId: source.id,
      type: "transfer",
      amount: -amount,
      description:
        input.description?.trim() || "Transferencia entre cuentas propias",
      targetAccount: destination.number,
      recipientName: null,
      balanceAfter: source.balance - amount,
      date,
      receiptId: id,
    };
    const destinationTransaction = {
      id: nextId + 1,
      accountId: destination.id,
      type: "transfer",
      amount,
      description: "Transferencia recibida entre cuentas propias",
      targetAccount: source.number,
      recipientName: null,
      balanceAfter: destination.balance + amount,
      date,
      receiptId: id,
    };
    sourceTransaction.receipt = receiptData({
      id,
      operation: "own-transfer",
      date,
      account: source,
      amount,
      sourceAccount: source.number,
      destinationAccount: destination.number,
      balanceAfter: sourceTransaction.balanceAfter,
    });
    destinationTransaction.receipt = receiptData({
      id,
      operation: "own-transfer",
      date,
      account: destination,
      amount,
      sourceAccount: source.number,
      destinationAccount: destination.number,
      balanceAfter: destinationTransaction.balanceAfter,
    });
    source.balance = sourceTransaction.balanceAfter;
    destination.balance = destinationTransaction.balanceAfter;
    database.transactions.push(sourceTransaction, destinationTransaction);
    await saveDatabase(database);
    return send(response, 201, {
      accounts: [source, destination],
      transaction: sourceTransaction,
    });
  }
  if (request.method === "POST" && resource === "third-party-transfers") {
    const input = await bodyOf(request);
    const amount = Number(input.amount);
    const source = database.accounts.find(
      (item) => String(item.id) === String(input.sourceAccountId),
    );
    const destinationNumber = String(
      input.destinationAccountNumber ?? "",
    ).replace(/\D/g, "");
    const destination = database.accounts.find(
      (item) => String(item.number).replace(/\D/g, "") === destinationNumber,
    );
    if (!source)
      return send(response, 404, { message: "La cuenta origen no existe." });
    if (!destination)
      return send(response, 404, {
        message: "La cuenta destinataria no existe.",
      });
    if (source.id === destination.id)
      return send(response, 400, {
        message: "La cuenta destinataria debe ser de otra persona.",
      });
    if (source.userId === destination.userId)
      return send(response, 400, {
        message:
          "La cuenta pertenece al mismo usuario. Usa transferencia entre cuentas propias.",
      });
    if (source.status !== "active" || destination.status !== "active")
      return send(response, 409, {
        message: "Las cuentas deben estar activas.",
      });
    if (!Number.isFinite(amount) || amount <= 0)
      return send(response, 400, {
        message: "El monto debe ser mayor que cero.",
      });
    if (amount > Number(source.balance) || Number(source.balance) - amount < 0)
      return send(response, 409, {
        message:
          "Saldo insuficiente en la cuenta origen. La operación no puede dejar saldo negativo.",
      });

    const nextId =
      Math.max(0, ...database.transactions.map((item) => Number(item.id))) + 1;
    const date = new Date().toISOString();
    const id = receiptId(nextId);
    const sourceTransaction = {
      id: nextId,
      accountId: source.id,
      type: "transfer",
      amount: -amount,
      description: input.description?.trim() || "Transferencia a terceros",
      targetAccount: destination.number,
      recipientName: null,
      balanceAfter: source.balance - amount,
      date,
      receiptId: id,
    };
    const destinationTransaction = {
      id: nextId + 1,
      accountId: destination.id,
      type: "transfer",
      amount,
      description: "Transferencia recibida",
      targetAccount: source.number,
      recipientName: null,
      balanceAfter: destination.balance + amount,
      date,
      receiptId: id,
    };
    sourceTransaction.receipt = receiptData({
      id,
      operation: "third-party-transfer",
      date,
      account: source,
      amount,
      sourceAccount: source.number,
      destinationAccount: destination.number,
      balanceAfter: sourceTransaction.balanceAfter,
    });
    destinationTransaction.receipt = receiptData({
      id,
      operation: "third-party-transfer",
      date,
      account: destination,
      amount,
      sourceAccount: source.number,
      destinationAccount: destination.number,
      balanceAfter: destinationTransaction.balanceAfter,
    });
    source.balance = sourceTransaction.balanceAfter;
    destination.balance = destinationTransaction.balanceAfter;
    database.transactions.push(sourceTransaction, destinationTransaction);
    await saveDatabase(database);
    return send(response, 201, {
      accounts: [source, destination],
      transaction: sourceTransaction,
    });
  }
  return send(response, 404, { message: "Ruta no encontrada." });
}

async function serveStatic(response, pathname) {
  const requested = pathname === "/" ? "/pages/operaciones.html" : pathname;
  const filePath = normalize(join(root, requested));
  if (!filePath.startsWith(root) || !existsSync(filePath))
    return send(response, 404, { message: "Archivo no encontrado." });
  const content = await readFile(filePath);
  response.writeHead(200, {
    "Content-Type": `${mimeTypes[extname(filePath)] || "application/octet-stream"}; charset=utf-8`,
  });
  response.end(content);
}

createServer(async (request, response) => {
  if (request.method === "OPTIONS")
    return send(response, 204, undefined, {
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (
      [
        "users",
        "login",
        "accounts",
        "transactions",
        "deposits",
        "withdrawals",
        "transfers",
        "third-party-transfers",
      ].some((path) => url.pathname.startsWith(`/${path}`))
    )
      return await handleApi(request, response, url);
    return await serveStatic(response, url.pathname);
  } catch (error) {
    console.error(error);
    send(response, 500, { message: "Error interno del servidor." });
  }
}).listen(port, () =>
  console.log(`Banco local disponible en http://localhost:${port}`),
);
