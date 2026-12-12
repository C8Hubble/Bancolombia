// Modal de confirmación reutilizable. Muestra la pregunta y, al confirmar, ejecuta action().
// Si action() falla, el error se ve en el mismo modal y se puede reintentar o cancelar.
// Devuelve una promesa con el resultado de action(), o null si el usuario canceló.
const dialog = document.querySelector("#confirm-dialog");
const title = document.querySelector("#confirm-dialog-title");
const message = document.querySelector("#confirm-dialog-message");
const errorMessage = document.querySelector("#confirm-dialog-error");
const icon = document.querySelector("#confirm-dialog-icon");
const cancelButton = document.querySelector("#confirm-dialog-cancel");
const acceptButton = document.querySelector("#confirm-dialog-accept");

function describeError(error) {
  if (error instanceof TypeError) return "No hay conexión con el servidor. Verifica que el backend esté activo.";
  return `${error.message}. Intenta de nuevo.`;
}

export function confirmAction({ heading, text, confirmLabel, danger = false, icon: iconText = "!", action }) {
  if (dialog.open) return Promise.resolve(null);

  return new Promise((resolve) => {
    const opener = document.activeElement;
    let label = confirmLabel;
    let busy = false;
    let result = null;

    function setBusy(value) {
      busy = value;
      acceptButton.disabled = value;
      cancelButton.disabled = value;
      acceptButton.textContent = value ? "Procesando…" : label;
      dialog.setAttribute("aria-busy", String(value));
    }

    async function onAccept() {
      if (busy) return;
      errorMessage.hidden = true;
      setBusy(true);
      try {
        result = await action();
        setBusy(false);
        dialog.close();
      } catch (error) {
        console.error(error);
        label = "Reintentar";
        setBusy(false);
        errorMessage.textContent = describeError(error);
        errorMessage.hidden = false;
      }
    }

    function onCancel() {
      if (!busy) dialog.close();
    }

    // Esc no cierra el modal mientras se procesa la acción.
    function onEscape(event) {
      if (busy) event.preventDefault();
    }

    function onClose() {
      acceptButton.removeEventListener("click", onAccept);
      cancelButton.removeEventListener("click", onCancel);
      dialog.removeEventListener("cancel", onEscape);
      dialog.removeEventListener("close", onClose);
      if (opener instanceof HTMLElement && opener.isConnected && !opener.disabled) opener.focus();
      resolve(result);
    }

    title.textContent = heading;
    message.textContent = text;
    icon.textContent = iconText;
    errorMessage.hidden = true;
    acceptButton.classList.toggle("danger", danger);
    dialog.classList.toggle("danger", danger);
    setBusy(false);

    acceptButton.addEventListener("click", onAccept);
    cancelButton.addEventListener("click", onCancel);
    dialog.addEventListener("cancel", onEscape);
    dialog.addEventListener("close", onClose);
    dialog.showModal();
    cancelButton.focus();
  });
}
