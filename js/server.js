import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const databasePath = join(root, "db.json");
const port = Number(process.env.PORT || 3000);
const mimeTypes = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };

async function readDatabase() { return JSON.parse(await readFile(databasePath, "utf8")); }
async function saveDatabase(database) { await writeFile(databasePath, `${JSON.stringify(database, null, 2)}\n`); }
function send(response, status, body, headers = {}) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", ...headers });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}
async function bodyOf(request) {
  let body = "";
  for await (const chunk of request) body += chunk;
  return body ? JSON.parse(body) : {};
}

function normalizeAccountNumber(value) {
  return String(value ?? "").replace(/\D/g, "");
}

async function handleApi(request, response, url) {
  const database = await readDatabase();
  const resource = url.pathname.split("/").filter(Boolean)[0];
  if (request.method === "GET" && resource === "accounts") {
    const userId = url.searchParams.get("userId");
    return send(response, 200, database.accounts.filter((account) => !userId || String(account.userId) === userId));
  }
  if (request.method === "GET" && resource === "transactions") {
    const accountId = url.searchParams.get("accountId");
    return send(response, 200, database.transactions.filter((transaction) => !accountId || String(transaction.accountId) === accountId));
  }
  if (request.method === "POST" && resource === "deposits") {
    const input = await bodyOf(request);
    const amount = Number(input.amount);
    const account = database.accounts.find((item) => String(item.id) === String(input.accountId));
    if (!account) return send(response, 404, { message: "La cuenta origen no existe." });
    if (account.status !== "active") return send(response, 409, { message: "La cuenta origen no está activa." });

    const targetNumber = normalizeAccountNumber(input.targetAccount);
    if (targetNumber) {
      const targetAccount = database.accounts.find((item) => normalizeAccountNumber(item.number) === targetNumber);
      if (!targetAccount) return send(response, 404, { message: "La cuenta destinataria no existe." });
      if (targetAccount.status !== "active") return send(response, 409, { message: "La cuenta destinataria no está activa." });
    }

    if (!Number.isFinite(amount) || amount <= 0) return send(response, 400, { message: "El monto debe ser mayor que cero." });
    const transaction = {
      id: Math.max(0, ...database.transactions.map((item) => Number(item.id))) + 1,
      accountId: account.id, type: "deposit", amount,
      description: input.description?.trim() || "Depósito a cuenta propia",
      targetAccount: input.targetAccount || null,
      recipientName: input.recipientName?.trim() || null,
      balanceAfter: account.balance + amount, date: new Date().toISOString()
    };
    account.balance = transaction.balanceAfter;
    database.transactions.push(transaction);
    await saveDatabase(database);
    return send(response, 201, { account, transaction });
  }
  return send(response, 404, { message: "Ruta no encontrada." });
}

async function serveStatic(response, pathname) {
  const requested = pathname === "/" ? "/pages/operaciones.html" : pathname;
  const filePath = normalize(join(root, requested));
  if (!filePath.startsWith(root) || !existsSync(filePath)) return send(response, 404, { message: "Archivo no encontrado." });
  const content = await readFile(filePath);
  response.writeHead(200, { "Content-Type": `${mimeTypes[extname(filePath)] || "application/octet-stream"}; charset=utf-8` });
  response.end(content);
}

createServer(async (request, response) => {
  if (request.method === "OPTIONS") return send(response, 204, undefined, { "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" });
  try {
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (["accounts", "transactions", "deposits"].some((path) => url.pathname.startsWith(`/${path}`))) return await handleApi(request, response, url);
    return await serveStatic(response, url.pathname);
  } catch (error) {
    console.error(error);
    send(response, 500, { message: "Error interno del servidor." });
  }
}).listen(port, () => console.log(`Banco local disponible en http://localhost:${port}`));
