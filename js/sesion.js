if (!sessionStorage.getItem('sesionSucursal')) {
  window.location.href = '../pages/login.html'
}

const btn_cerrarSesion = document.getElementById("logout-btn")

btn_cerrarSesion.addEventListener("click", () => {
  sessionStorage.removeItem('sesionSucursal');
  window.location.href = '../index.html'
})
// Usuario de la sesión activa. Lo deja el login en window.BANK_SESSION o en localStorage("bankUserId").
// Devuelve null si no hay sesión o si el id no es un número entero positivo.
const SESSION_KEY = "sesionSucursal";

export function getSessionUser() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw);
    // Soporta tanto { id, name, ... } como { user: { id, ... } } o [ { id, ... } ]
    if (Array.isArray(parsed)) return parsed[0] ?? null;
    if (parsed?.user && typeof parsed.user === "object") return parsed.user;
    return parsed;
  } catch {
    return null;
  }
}

export function getSessionUserId() {
  const user = getSessionUser();
  const userId = String(
    user?.id ?? window.BANK_SESSION?.userId ?? localStorage.getItem("bankUserId") ?? ""
  ).trim();

  // Permite tanto IDs numéricos ("1", "25") como alfanuméricos de json-server ("a1b2")
  return userId.length > 0 ? userId : null;
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("bankUserId");
}