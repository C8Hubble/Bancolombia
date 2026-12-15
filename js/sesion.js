// Usuario de la sesión activa. Lo deja el login en window.BANK_SESSION o en localStorage("bankUserId").
// Devuelve null si no hay sesión o si el id no es un número entero positivo.
export function getSessionUserId() {
  const userId = String(window.BANK_SESSION?.userId ?? localStorage.getItem("bankUserId") ?? "").trim();
  return /^[1-9]\d*$/.test(userId) ? userId : null;
}

export function clearSession() {
  localStorage.removeItem("bankUserId");
}
