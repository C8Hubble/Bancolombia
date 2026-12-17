import {
  obtenerDatosUsuario,
  buscarCuentaPorNumero,
  ejecutarMovimientoSimple,
  ejecutarTransferencia
} from "./api.js";

// ================= UTILIDADES =================
const formatearCOP = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(valor);

const obtenerIniciales = (nombre) =>
  nombre.split(" ").slice(0, 2).map((p) => p[0]).join("").toUpperCase();

const alerta = (title, text, icon) =>
  Swal.fire({ title, text, icon, confirmButtonColor: "#2C2A29" });

// ================= REFERENCIAS DOM =================
const selectOrigen = document.querySelector("#cuenta-origen");
const selectDestinoPropio = document.querySelector("#cuenta-destino-propia");
const inputDestinoTercero = document.querySelector("#cuenta-destino");
const estadoDestino = document.querySelector("#estado-cuenta-destino");
const inputValor = document.querySelector("#valor-transferencia");
const inputDescripcion = document.querySelector("#descripcion-transferencia");
const form = document.querySelector("#form-transferencia");

// ================= ESTADO =================
let usuarioActivo = null;
let cuentasUsuario = [];
let cuentaTerceroValidada = null;
let tipoOperacion = sessionStorage.getItem("operationType") || "deposit";

// ================= SESIÓN Y PERFIL =================
function validarSesion() {
  const sesion = sessionStorage.getItem("sesionSucursal");
  if (!sesion) {
    window.location.href = "./login.html";
    return null;
  }
  return JSON.parse(sesion);
}

function pintarPerfil(usuario) {
  document.querySelector("#perfil-nombre").textContent = usuario.name;
  document.querySelector("#perfil-avatar").textContent = obtenerIniciales(usuario.name);
  document.querySelector("#saludo-usuario").textContent = `Hola, ${usuario.name.split(" ")[0]}`;
}

// ================= HELPERS DE FORMULARIO =================
const obtenerValorNumerico = () => Number(inputValor.value.replace(/\D/g, ""));
const obtenerCuentaOrigen = () => cuentasUsuario.find((c) => String(c.id) === selectOrigen.value);
const obtenerCuentaDestinoPropia = () => cuentasUsuario.find((c) => String(c.id) === selectDestinoPropio.value);

function nombreCuenta(cuenta) {
  const tipo = cuenta.type === "savings" ? "Ahorros" : "Corriente";
  const alias = cuenta.alias ? ` (${cuenta.alias})` : "";
  return `${tipo} **** ${cuenta.number.slice(-4)}${alias}`;
}

// ================= RENDERIZADO Y RESUMEN =================
function renderizarSelectsCuentas() {
  const opciones = cuentasUsuario
    .map((c) => `<option value="${c.id}">${nombreCuenta(c)} — ${formatearCOP(c.balance)} COP</option>`)
    .join("");

  selectOrigen.innerHTML = opciones || '<option value="">No tienes cuentas activas</option>';

  // Filtrar para que en "cuentas propias" NO aparezca la misma cuenta origen como destino
  const cuentasDestinoDisponibles = cuentasUsuario.filter(
    (c) => String(c.id) !== selectOrigen.value
  );

  selectDestinoPropio.innerHTML = cuentasDestinoDisponibles.length > 0
    ? cuentasDestinoDisponibles
      .map((c) => `<option value="${c.id}">${nombreCuenta(c)} — ${formatearCOP(c.balance)} COP</option>`)
      .join("")
    : '<option value="">No tienes otras cuentas propias</option>';

  actualizarResumen();
}

function actualizarResumen() {
  const origen = obtenerCuentaOrigen();
  const monto = obtenerValorNumerico();
  const esPropia = tipoOperacion === "own-transfer";
  const esTransferencia = esPropia || tipoOperacion === "third-party-transfer";
  const destino = esPropia ? obtenerCuentaDestinoPropia() : cuentaTerceroValidada;

  document.querySelector("#resumen-origen").textContent = origen ? nombreCuenta(origen) : "Sin cuenta";
  document.querySelector("#resumen-saldo").textContent = origen ? `${formatearCOP(origen.balance)} COP` : "$ 0 COP";

  document.querySelector("#resumen-destino-label").hidden = !esTransferencia;
  document.querySelector("#resumen-destino").hidden = !esTransferencia;
  document.querySelector("#resumen-destino").textContent = destino
    ? nombreCuenta(destino)
    : esPropia
      ? "Sin otra cuenta propia"
      : "Pendiente por validar";

  const restaSaldo = tipoOperacion === "withdrawal" || esTransferencia;
  const saldoActual = Number(origen?.balance || 0);
  const saldoInsuficiente = restaSaldo && origen && monto > saldoActual;
  const saldoFinal = restaSaldo ? saldoActual - monto : saldoActual + monto;

  const resumenTotalEl = document.querySelector("#resumen-total");
  if (!origen) {
    resumenTotalEl.textContent = "$ 0 COP";
    resumenTotalEl.classList.remove("text-danger");
  } else if (saldoInsuficiente) {
    resumenTotalEl.textContent = "Saldo insuficiente";
    resumenTotalEl.classList.add("text-danger");
  } else {
    resumenTotalEl.textContent = `${formatearCOP(saldoFinal)} COP`;
    resumenTotalEl.classList.remove("text-danger");
  }
}


function seleccionarOperacion(tipo, limpiarMonto = false) {
  tipoOperacion = tipo;
  sessionStorage.setItem("operationType", tipo);

  const esRetiro = tipo === "withdrawal";
  const esTerceros = tipo === "third-party-transfer";
  const esPropia = tipo === "own-transfer";
  const esTransferencia = esTerceros || esPropia;

  // Actualizar estado visual de botones
  document.querySelector("#operacion-depositar").setAttribute("aria-pressed", String(tipo === "deposit"));
  document.querySelector("#operacion-retirar").setAttribute("aria-pressed", String(esRetiro));
  document.querySelector("#operacion-transferir-propias").setAttribute("aria-pressed", String(esPropia));
  document.querySelector("#operacion-transferir-terceros").setAttribute("aria-pressed", String(esTerceros));

  // Mostrar/ocultar campos destino
  document.querySelector("#campo-cuenta-destino").hidden = !esTerceros;
  document.querySelector("#campo-cuenta-destino-propia").hidden = !esPropia;

  // Actualizar textos
  document.querySelector("#label-cuenta").textContent = esRetiro
    ? "Cuenta para retirar el dinero"
    : esTransferencia ? "Cuenta origen" : "Cuenta para recibir el depósito";

  document.querySelector("#label-valor").textContent = esRetiro
    ? "Valor a retirar (COP)"
    : esTransferencia ? "Valor a transferir (COP)" : "Valor a depositar (COP)";

  document.querySelector("#confirmar-transferencia span").textContent = esRetiro
    ? "Confirmar retiro"
    : esTransferencia ? "Confirmar transferencia" : "Confirmar depósito";

  document.querySelector("#label-saldo-final").textContent = esRetiro
    ? "Saldo después del retiro"
    : esTransferencia ? "Saldo después de transferir" : "Saldo después del depósito";

  if (limpiarMonto) {
    inputValor.value = "";
    document.querySelectorAll("[data-monto]").forEach((btn) => btn.setAttribute("aria-pressed", "false"));
  }

  actualizarResumen();
}

// ================= EVENTOS =================
function configurarEventos() {
  // Botones de tipo de operación
  document.querySelector("#operacion-depositar").addEventListener("click", () => seleccionarOperacion("deposit", true));
  document.querySelector("#operacion-retirar").addEventListener("click", () => seleccionarOperacion("withdrawal", true));
  document.querySelector("#operacion-transferir-propias").addEventListener("click", () => seleccionarOperacion("own-transfer", true));
  document.querySelector("#operacion-transferir-terceros").addEventListener("click", () => seleccionarOperacion("third-party-transfer", true));

  // Montos sugeridos
  document.querySelectorAll("[data-monto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-monto]").forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      inputValor.value = Number(btn.dataset.monto).toLocaleString("es-CO");
      actualizarResumen();
    });
  });

  // Formateo en tiempo real del input de valor
  inputValor.addEventListener("input", () => {
    const valor = obtenerValorNumerico();
    inputValor.value = valor ? valor.toLocaleString("es-CO") : "";
    actualizarResumen();
  });

  // Cambios en selects
  selectOrigen.addEventListener("change", actualizarResumen);
  selectDestinoPropio.addEventListener("change", actualizarResumen);

  // Limpiar validación si editan el número de cuenta tercero
  inputDestinoTercero.addEventListener("input", () => {
    cuentaTerceroValidada = null;
    estadoDestino.textContent = "";
    actualizarResumen();
  });

  // Botón validar cuenta destino tercero
  document.querySelector("#buscar-cuenta-destino").addEventListener("click", async () => {
    const origen = obtenerCuentaOrigen();
    const cuenta = await buscarCuentaPorNumero(inputDestinoTercero.value);

    if (!cuenta) {
      cuentaTerceroValidada = null;
      estadoDestino.textContent = "La cuenta no existe.";
      estadoDestino.className = "text-danger";
    } else if (origen && cuenta.id === origen.id) {
      cuentaTerceroValidada = null;
      estadoDestino.textContent = "No puedes transferir a la misma cuenta origen.";
      estadoDestino.className = "text-danger";
    } else {
      cuentaTerceroValidada = cuenta;
      estadoDestino.textContent = `Cuenta válida: ${nombreCuenta(cuenta)}`;
      estadoDestino.className = "text-success";
    }
    actualizarResumen();
  });

  // Cerrar sesión
  document.querySelector("#logout-btn")?.addEventListener("click", () => {
    sessionStorage.removeItem("sesionSucursal");
    window.location.href = "./login.html";
  });

  // Envío del formulario
  form.addEventListener("submit", procesarOperacion);
}

async function procesarOperacion(e) {
  e.preventDefault();
  const origen = obtenerCuentaOrigen();
  const monto = obtenerValorNumerico();
  const esPropia = tipoOperacion === "own-transfer";
  const esTransferencia = esPropia || tipoOperacion === "third-party-transfer";
  const destino = esPropia ? obtenerCuentaDestinoPropia() : cuentaTerceroValidada;

  // Validaciones
  if (!origen) return alerta("Sin cuenta", "No tienes una cuenta origen válida.", "warning");
  if (monto <= 0) return alerta("Monto inválido", "Ingresa un valor mayor a $0.", "warning");
  if ((tipoOperacion === "withdrawal" || esTransferencia) && monto > Number(origen.balance)) {
    return alerta("Saldo insuficiente", "No tienes fondos suficientes para esta operación.", "warning");
  }
  if (esTransferencia && (!destino || destino.id === origen.id)) {
    return alerta("Destino inválido", "Selecciona o valida una cuenta destino distinta a la origen.", "warning");
  }
  // Pedir confirmación antes de guardar
  const confirmacion = await Swal.fire({
    title: "¿Confirmar operación?",
    html: `<b>${formatearCOP(monto)} COP</b><br>Cuenta: ${nombreCuenta(origen)}`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Confirmar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#2C2A29",
  });

  if (!confirmacion.isConfirmed) return;

  const btnSubmit = document.querySelector("#confirmar-transferencia");
  btnSubmit.disabled = true;

  try {
    let resultado;
    if (esTransferencia) {
      resultado = await ejecutarTransferencia({
        cuentaOrigen: origen,
        cuentaDestino: destino,
        monto,
        descripcion: inputDescripcion.value.trim(),
      });
    } else {
      resultado = await ejecutarMovimientoSimple({
        cuenta: origen,
        tipo: tipoOperacion,
        monto,
        descripcion: inputDescripcion.value.trim(),
      });
    }

    // Recargar saldos actualizados desde db.json
    cuentasUsuario = cuentasUsuario.map((c) => {
      if (String(c.id) === String(origen.id)) return resultado.cuentaActualizada;
      if (esTransferencia && String(c.id) === String(destino.id)) {
        return { ...c, balance: Number(c.balance) + monto };
      }
      return c;
    });
    sessionStorage.setItem("cacheCuentas", JSON.stringify(cuentasUsuario));
    renderizarSelectsCuentas();
    inputValor.value = "";
    cuentaTerceroValidada = null;
    inputDestinoTercero.value = "";
    estadoDestino.textContent = "";
    renderizarSelectsCuentas();

    document.querySelectorAll("[data-monto]").forEach((b) => b.setAttribute("aria-pressed", "false"));

    await Swal.fire({
      title: "¡Operación exitosa!",
      html: `
        <div class="text-start small mt-2">
          <p class="mb-1"><b>Comprobante:</b> #${resultado.transaccion.id}</p>
          <p class="mb-1"><b>Valor:</b> ${formatearCOP(monto)} COP</p>
          <p class="mb-0"><b>Nuevo saldo:</b> ${formatearCOP(resultado.cuentaActualizada.balance)} COP</p>
        </div>
      `,
      icon: "success",
      confirmButtonColor: "#2C2A29",
    });
  } catch (error) {
    console.error(error);
    alerta("Error", "No se pudo procesar la operación. Verifica json-server.", "error");
  } finally {
    btnSubmit.disabled = false;
  }
}

// ================= INICIALIZACIÓN =================
async function init() {
  usuarioActivo = validarSesion();
  if (!usuarioActivo) return;

  pintarPerfil(usuarioActivo);
  configurarEventos();

  const cacheCuentas = sessionStorage.getItem("cacheCuentas");
  if (cacheCuentas) {
    cuentasUsuario = JSON.parse(cacheCuentas);
    renderizarSelectsCuentas();
    seleccionarOperacion(tipoOperacion);
  }

  try {
    cuentasUsuario = await obtenerDatosUsuario(usuarioActivo.id);
    sessionStorage.setItem("cacheCuentas", JSON.stringify(cuentasUsuario))
    renderizarSelectsCuentas();
    seleccionarOperacion(tipoOperacion);
  } catch (error) {
    alerta("Error de conexión", "No se pudieron cargar tus cuentas desde json-server.", error);
  }
}

await init();
