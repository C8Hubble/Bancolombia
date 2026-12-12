// Genera db.json con datos 100% ficticios para la demo (20 usuarios, sus cuentas y movimientos).
// Siempre produce el mismo resultado y SOBRESCRIBE el archivo de salida.
// Uso: node scripts/seed-db.mjs [ruta-de-salida]   (por defecto, db.json en la raíz del repo)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const output = process.argv[2] ?? fileURLToPath(new URL("../db.json", import.meta.url));

// PRNG determinista para que el resultado sea reproducible.
let seed = 20261211;
function random() {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (min, max) => Math.floor(random() * (max - min + 1)) + min;
const pick = (list) => list[int(0, list.length - 1)];
const money = (min, max, step = 10_000) => int(min / step, max / step) * step;
const between = (from, to) => new Date(from.getTime() + random() * (to.getTime() - from.getTime()));
const iso = (date) => new Date(Math.floor(date.getTime() / 1000) * 1000).toISOString().replace(".000Z", "Z");
const slug = (text) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const NAMES = [
  "Laura Gómez", "Andrés Restrepo", "Valentina Ríos", "Santiago Ospina", "Mariana Cárdenas",
  "Julián Zapata", "Daniela Henao", "Felipe Arango", "Camila Mejía", "Sebastián Duque",
  "Isabella Correa", "Mateo Londoño", "Sara Villegas", "Nicolás Patiño", "Luisa Montoya",
  "Tomás Giraldo", "Manuela Toro", "Alejandro Uribe", "Paula Castaño", "David Echeverri",
];

const END = new Date("2026-12-10T23:00:00Z");
const users = [];
const accounts = [];
let accountNumber = 4001234567;

NAMES.forEach((name, index) => {
  const id = index + 1;
  const [first, last] = slug(name).split(" ");
  const user = id === 1
    ? { // Se conserva la usuaria original para no romper lo que ya la usa.
        id, name, document: "1000000001", birthDate: "1998-05-14", email: "laura@correo.com",
        phone: "3000000000", password: "Demo1234*", role: "client", createdAt: "2026-01-10T10:00:00Z",
      }
    : {
        id, name,
        document: String(1000000000 + id),
        birthDate: iso(between(new Date("1965-01-01"), new Date("2004-12-31"))).slice(0, 10),
        email: `${first}.${last}@correo.test`,
        phone: `300000${String(id).padStart(4, "0")}`,
        password: "Demo1234*",
        role: "client",
        createdAt: iso(between(new Date("2024-01-15"), new Date("2026-06-30"))),
      };
  users.push(user);

  const accountCount = id === 1 ? 2 : int(1, 3);
  for (let n = 0; n < accountCount; n += 1) {
    const isFirst = n === 0;
    const type = isFirst ? "savings" : pick(["savings", "checking", "checking"]);
    const createdAt = id === 1 && isFirst
      ? new Date("2026-01-10T10:05:00Z")
      : between(new Date(user.createdAt), new Date("2026-09-30"));
    const account = {
      id: accounts.length + 1,
      userId: id,
      number: String(id === 1 && isFirst ? 4001234567 : (accountNumber += int(137, 9871))),
      type,
      balance: 0,
      status: "active",
      createdAt: iso(createdAt),
      exempt4x1000: isFirst && type === "savings",
    };
    if (isFirst) account.alias = "Cuenta de Ahorros Principal";
    if (type === "savings") account.pocketsBalance = random() < 0.6 ? money(20_000, 600_000) : 0;
    accounts.push(account);
  }
});

// Dos cuentas inactivas para probar ese estado en la UI.
accounts.filter((account) => account.type === "checking").slice(0, 2).forEach((account) => {
  account.status = "inactive";
});

// Eventos ordenados por fecha para que los saldos de origen y destino cuadren.
const events = [];
for (const account of accounts) {
  const opened = new Date(account.createdAt);
  events.push({ date: new Date(opened.getTime() + 5 * 60_000), account, kind: "opening" });
  const count = int(6, 14);
  for (let n = 0; n < count; n += 1) {
    events.push({ date: between(new Date(opened.getTime() + 3_600_000), END), account, kind: pick(["deposit", "deposit", "withdrawal", "transfer", "transfer"]) });
  }
}
events.sort((a, b) => a.date - b.date);

const DEPOSITS = ["Pago de nómina", "Consignación en efectivo", "Abono de honorarios", "Reembolso de gastos", "Prima de servicios", "Venta de artículos"];
const WITHDRAWALS = ["Retiro en cajero", "Retiro en corresponsal", "Retiro en oficina"];
const TRANSFERS = ["Pago de arriendo", "Pago de servicios", "Aporte familiar", "Pago de deuda", "Regalo de cumpleaños", "Cuota de viaje"];

const transactions = [];
const userName = (userId) => users.find((user) => user.id === userId).name;
function addTransaction(account, type, amount, description, date, target = null) {
  account.balance += type === "deposit" ? amount : -amount;
  transactions.push({
    id: 0,
    accountId: account.id,
    type,
    amount,
    description,
    targetAccount: target?.number ?? null,
    recipientName: target ? userName(target.userId) : null,
    balanceAfter: account.balance,
    date: iso(date),
  });
}

for (const { date, account, kind } of events) {
  // Una cuenta inactiva no puede retirar ni transferir: solo recibe depósitos.
  if (account.status === "inactive" && (kind === "withdrawal" || kind === "transfer")) continue;
  if (kind === "opening") {
    addTransaction(account, "deposit", money(100_000, 5_000_000, 50_000), "Depósito inicial", date);
  } else if (kind === "deposit") {
    addTransaction(account, "deposit", money(50_000, 3_000_000), pick(DEPOSITS), date);
  } else if (kind === "withdrawal") {
    const amount = money(20_000, 800_000);
    if (amount <= account.balance) addTransaction(account, "withdrawal", amount, pick(WITHDRAWALS), date);
  } else {
    const amount = money(10_000, 1_500_000);
    const candidates = accounts.filter((other) => other.id !== account.id && other.status === "active" && new Date(other.createdAt) < date);
    if (amount > account.balance || !candidates.length) continue;
    const target = pick(candidates);
    addTransaction(account, "transfer", amount, pick(TRANSFERS), date, target);
    addTransaction(target, "deposit", amount, `Transferencia recibida de ${userName(account.userId)}`, new Date(date.getTime() + 1000));
  }
}
transactions.forEach((transaction, index) => { transaction.id = index + 1; });

writeFileSync(output, `${JSON.stringify({ users, accounts, transactions }, null, 2)}\n`);
console.log(`users=${users.length} accounts=${accounts.length} transactions=${transactions.length}`);
