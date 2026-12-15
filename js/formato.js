const currency = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const shortDate = new Intl.DateTimeFormat("es-CO", { day: "2-digit", month: "short", year: "numeric" });
const longDate = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const ACCOUNT_TYPES = {
  savings: { name: "Cuenta de Ahorros", yield: 4.5 },
  checking: { name: "Cuenta Corriente", yield: 0 },
};

export function formatCurrency(value) {
  return `${currency.format(Number(value) || 0)} COP`;
}

export function formatSignedAmount(value, isIncome) {
  return `${isIncome ? "+" : "-"}${currency.format(Math.abs(Number(value) || 0))}`;
}

export function formatShortDate(isoDate) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "No disponible";
  // Formato "02 dic 2026": se arma por partes porque es-CO agrega "de" y puntos según el navegador.
  const parts = Object.fromEntries(shortDate.formatToParts(date).map(({ type, value }) => [type, value]));
  return `${parts.day} ${parts.month.replace(/\./g, "")} ${parts.year}`;
}

export function formatLongDate(date) {
  const text = longDate.format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function toLocalIsoDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatYield(value) {
  if (!Number.isFinite(value)) return "No disponible";
  return `${value.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% E.A.`;
}

export function accountTypeName(type) {
  return ACCOUNT_TYPES[type]?.name ?? "Cuenta";
}

export function accountTypeYield(type) {
  return ACCOUNT_TYPES[type]?.yield ?? null;
}

export function lastDigits(number, count = 4) {
  return String(number ?? "").slice(-count);
}

export function initials(fullName) {
  const words = fullName.trim().split(/\s+/);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2);
  return letters.toUpperCase();
}
