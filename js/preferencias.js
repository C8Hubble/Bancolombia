// Preferencias de seguridad por cuenta (pagos sin contacto, alertas y tope diario). El backend todavía
// no tiene endpoints para guardarlas, así que se conservan en localStorage del navegador.
// El bloqueo de la cuenta NO va aquí: se guarda en el backend (ver estado-cuenta.js).
const STORAGE_PREFIX = "bancolombia:cuenta:";

export const DAILY_LIMITS = [2_000_000, 5_000_000, 10_000_000];

const DEFAULT_PREFERENCES = {
  contactless: true,
  alerts: true,
  dailyLimit: 5_000_000,
};

export function readPreferences(accountId) {
  try {
    const { frozen, ...saved } = JSON.parse(localStorage.getItem(STORAGE_PREFIX + accountId)) ?? {};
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
