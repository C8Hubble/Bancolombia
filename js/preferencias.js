// Preferencias de seguridad por cuenta. El backend todavía no tiene endpoints para
// guardarlas, así que se conservan en localStorage del navegador.
const STORAGE_PREFIX = "bancolombia:cuenta:";

export const DAILY_LIMITS = [2_000_000, 5_000_000, 10_000_000];

const DEFAULT_PREFERENCES = {
  contactless: true,
  alerts: true,
  dailyLimit: 5_000_000,
  frozen: false,
};

export function readPreferences(accountId) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_PREFIX + accountId)) ?? {};
    return { ...DEFAULT_PREFERENCES, ...saved };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(accountId, changes) {
  const preferences = { ...readPreferences(accountId), ...changes };
  try {
    localStorage.setItem(STORAGE_PREFIX + accountId, JSON.stringify(preferences));
  } catch {
    // Sin almacenamiento disponible (modo privado o cuota llena): el cambio vive solo en esta vista.
  }
  return preferences;
}

export function accountStatus(account) {
  if (readPreferences(account.id).frozen) return { label: "Congelada", modifier: "frozen" };
  if (account.status === "active") return { label: "Activa", modifier: "active" };
  return { label: "Inactiva", modifier: "inactive" };
}

export function renderStatusTag(tag, account) {
  const { label, modifier } = accountStatus(account);
  tag.textContent = label;
  tag.className = `tag account-status ${modifier}`;
}
