// Estados de una cuenta, guardados en account.status del backend.
//   active   → opera normal.
//   blocked  → congelada temporalmente por el titular; no puede generar movimientos.
//   inactive → inactiva por el banco; no puede generar movimientos.
//   closed   → eliminada definitivamente por el titular; no se muestra ni se puede reactivar.
export const ACCOUNT_STATUS = {
  active: { label: "Activa", modifier: "active" },
  blocked: { label: "Congelada", modifier: "frozen" },
  inactive: { label: "Inactiva", modifier: "inactive" },
  closed: { label: "Eliminada", modifier: "inactive" },
};

export function accountStatus(account) {
  return ACCOUNT_STATUS[account?.status] ?? ACCOUNT_STATUS.inactive;
}

// Única regla para saber si una cuenta puede hacer movimientos (transferir, retirar, depositar).
// Operaciones e Historial deberían usarla antes de crear cualquier movimiento.
export function canMakeMovements(account) {
  return account?.status === "active";
}

export function canToggleBlock(account) {
  return account?.status === "active" || account?.status === "blocked";
}

export function isVisible(account) {
  return account?.status !== "closed";
}

export function renderStatusTag(tag, account) {
  const { label, modifier } = accountStatus(account);
  tag.textContent = label;
  tag.className = `tag account-status ${modifier}`;
}
