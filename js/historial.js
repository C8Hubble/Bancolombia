import {
    getAccounts,
    getUsers,
    getTransactions
} from "./api.js";



const tabla = document.getElementById("tabla-historial");

const filtroCuenta = document.getElementById("filtro-cuenta");
const filtroTipo = document.getElementById("filtro-tipo");

const fechaDesde = document.getElementById("fecha-desde-filtro");
const fechaHasta = document.getElementById("fecha-hasta-filtro");

const contenedorNumerosPagina = document.getElementById("numeros-pagina");
const btnAnterior = document.getElementById("btn-pagina-anterior");
const btnSiguiente = document.getElementById("btn-pagina-siguiente");

const FILAS_POR_PAGINA = 7;
let paginaActual = 1;
let movimientos = [];
let movimientosFiltrados = [];

const btnLimpiarFiltros = document.getElementById("btn-limpiar-filtros");

btnLimpiarFiltros.addEventListener("click", () => {
    filtroCuenta.value = "";
    filtroTipo.value = "";
    fechaDesde.value = "";
    fechaHasta.value = "";

    movimientosFiltrados = [...movimientos];
    mostrarMovimientos(true);
});

function adaptarMovimientos(transacciones, cuentas, usuarios) {
    return transacciones.map(transaccion => {
        const cuenta = cuentas.find(c => c.id === transaccion.accountId);
        const usuario = usuarios.find(u => u.id === cuenta?.userId);

        return {
            id: transaccion.id,
            accountId: transaccion.accountId,
            descripcion: transaccion.description,
            usuario: {
                nombre: usuario?.name || "Usuario desconocido"
            },
            tipo: transaccion.type === "deposit"
                ? "entrada"
                : transaccion.type === "transfer"
                    ? "salida"
                    : "retiro",
            etiqueta: transaccion.type === "deposit"
                ? "Depósito"
                : transaccion.type === "transfer"
                    ? "Transferencia enviada"
                    : "Retiro",
            tipoOriginal: transaccion.type,
            cuenta: cuenta
                ? `Ahorros **** ${cuenta.number.slice(-4)}`
                : "Cuenta desconocida",
            fecha: new Date(transaccion.date).toLocaleString("es-CO"),
            fechaOriginal: transaccion.date,
            valor: transaccion.type === "deposit"
                ? transaccion.amount
                : -transaccion.amount
        };
    });
}

function cargarFiltroCuentas(cuentas) {
    filtroCuenta.innerHTML = `<option value="">Todas las cuentas</option>`;
    cuentas.forEach(cuenta => {
        filtroCuenta.innerHTML += `
            <option value="${cuenta.id}">
                ${cuenta.number}
            </option>
        `;
    });
}

function obtenerCuentaInicial() {
    const params = new URLSearchParams(window.location.search);
    const cuentaUrl = params.get("accountId") || params.get("cuenta");

    if (cuentaUrl) {
        return cuentaUrl;
    }

    // Respaldo opcional si la otra vista guarda la cuenta en storage
    const cuentaStorage =
        sessionStorage.getItem("historialAccountId") ||
        localStorage.getItem("historialAccountId");

    if (cuentaStorage) {
        sessionStorage.removeItem("historialAccountId");
        localStorage.removeItem("historialAccountId");
        return cuentaStorage;
    }

    return "";
}

async function cargarDatos() {
    try {
        const [cuentas, usuarios, transacciones] = await Promise.all([
            getAccounts(),
            getUsers(),
            getTransactions()
        ]);

        movimientos = adaptarMovimientos(transacciones, cuentas, usuarios);
        cargarFiltroCuentas(cuentas);

        const cuentaInicial = obtenerCuentaInicial();
        const existeCuenta = Array.from(filtroCuenta.options).some(
            option => String(option.value) === String(cuentaInicial)
        );

        if (cuentaInicial && existeCuenta) {
            filtroCuenta.value = String(cuentaInicial);
            aplicarFiltros();
        } else {
            movimientosFiltrados = [...movimientos];
            mostrarMovimientos(true);
        }
    } catch (error) {
        console.error("Error al cargar el historial:", error.message);
    }
}

function aplicarFiltros() {
    const cuentaSeleccionada = filtroCuenta.value;
    const tipoSeleccionado = filtroTipo.value;
    const desde = fechaDesde.value;
    const hasta = fechaHasta.value;

    movimientosFiltrados = movimientos.filter(movimiento => {
        const coincideCuenta = !cuentaSeleccionada ||
            String(movimiento.accountId) === String(cuentaSeleccionada);

        const coincideTipo = !tipoSeleccionado ||
            movimiento.tipoOriginal === tipoSeleccionado;

        const fechaMovimiento = movimiento.fechaOriginal.slice(0, 10);
        const coincideDesde = !desde || fechaMovimiento >= desde;
        const coincideHasta = !hasta || fechaMovimiento <= hasta;

        return coincideCuenta && coincideTipo && coincideDesde && coincideHasta;
    });

    mostrarMovimientos(true);
}

filtroCuenta.addEventListener("change", aplicarFiltros);
filtroTipo.addEventListener("change", aplicarFiltros);
fechaDesde.addEventListener("change", aplicarFiltros);
fechaHasta.addEventListener("change", aplicarFiltros);

btnAnterior?.addEventListener("click", () => {
    if (paginaActual > 1) {
        paginaActual -= 1;
        mostrarMovimientos(false);
    }
});

btnSiguiente?.addEventListener("click", () => {
    const totalPaginas = Math.max(1, Math.ceil(movimientosFiltrados.length / FILAS_POR_PAGINA));
    if (paginaActual < totalPaginas) {
        paginaActual += 1;
        mostrarMovimientos(false);
    }
});

function actualizarControlesPaginacion(totalPaginas) {
    if (!contenedorNumerosPagina || !btnAnterior || !btnSiguiente) return;

    btnAnterior.disabled = paginaActual <= 1;
    btnSiguiente.disabled = paginaActual >= totalPaginas;

    contenedorNumerosPagina.innerHTML = "";

    let paginas = [];

    if (totalPaginas <= 5) {
        // Si hay pocas páginas, mostrar todas.
        for (let i = 1; i <= totalPaginas; i++) {
            paginas.push(i);
        }
    } else if (paginaActual <= 3) {
        paginas = [1, 2, 3, 4, "...", totalPaginas];
    } else if (paginaActual >= totalPaginas - 2) {
        paginas = [
            1, "...",
            totalPaginas - 3,
            totalPaginas - 2,
            totalPaginas - 1,
            totalPaginas
        ];
    } else {
        paginas = [
            1,
            "...",
            paginaActual - 1,
            paginaActual,
            paginaActual + 1,
            "...",
            totalPaginas
        ];
    }

    paginas.forEach(numero => {
        if (numero === "...") {
            const puntos = document.createElement("span");
            puntos.textContent = "...";
            puntos.className = "pag-puntos";
            contenedorNumerosPagina.appendChild(puntos);
            return;
        }

        const btnPagina = document.createElement("button");
        btnPagina.type = "button";
        btnPagina.textContent = numero;
        btnPagina.className = `pag-btn ${numero === paginaActual ? "is-active" : ""}`;
        btnPagina.setAttribute("aria-label", `Ir a la página ${numero}`);

        if (numero === paginaActual) {
            btnPagina.setAttribute("aria-current", "page");
        }

        btnPagina.addEventListener("click", () => {
            paginaActual = numero;
            mostrarMovimientos(false);
        });

        contenedorNumerosPagina.appendChild(btnPagina);
    });
}

function mostrarMovimientos(resetearPagina = false) {
    if (resetearPagina) {
        paginaActual = 1;
    }

    const totalItems = movimientosFiltrados.length;
    const totalPaginas = Math.max(1, Math.ceil(totalItems / FILAS_POR_PAGINA));

    if (paginaActual > totalPaginas) {
        paginaActual = totalPaginas;
    }

    const inicio = (paginaActual - 1) * FILAS_POR_PAGINA;
    const fin = inicio + FILAS_POR_PAGINA;
    const paginaMovimientos = movimientosFiltrados.slice(inicio, fin);

    tabla.innerHTML = "";

    if (!paginaMovimientos.length) {
        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-secondary py-4">
                    No hay movimientos que coincidan con los filtros.
                </td>
            </tr>
        `;
        actualizarControlesPaginacion(totalPaginas);
        return;
    }

    paginaMovimientos.forEach(movimiento => {
        const estilo = movimiento.tipo === "entrada"
            ? {
                icono: "bi-arrow-down-left",
                fondo: "bg-success-subtle",
                color: "text-success",
                valor: "text-success"
            }
            : movimiento.tipo === "salida"
                ? {
                    icono: "bi-arrow-up-right",
                    fondo: "bg-danger-subtle",
                    color: "text-danger",
                    valor: "text-danger"
                }
                : {
                    icono: "bi-cash",
                    fondo: "bg-secondary-subtle",
                    color: "text-secondary",
                    valor: "text-danger"
                };

        const valor = `${movimiento.valor >= 0 ? "+" : "-"}$ ${Math.abs(movimiento.valor).toLocaleString("es-CO")} COP`;

        tabla.innerHTML += `
            <tr>
                <td>
                    <div class="d-flex align-items-center gap-2">
                        <div class="rounded-circle ${estilo.fondo} p-2">
                            <i class="bi ${estilo.icono} ${estilo.color}"></i>
                        </div>

                        <span class="fw-semibold">
                            ${movimiento.descripcion} · ${movimiento.usuario.nombre}
                        </span>
                    </div>
                </td>

                <td>
                    <span class="badge rounded-pill ${estilo.fondo} ${estilo.color}">
                        ${movimiento.etiqueta}
                    </span>
                </td>

                <td>${movimiento.cuenta}</td>

                <td>${movimiento.fecha}</td>

                <td class="text-end fw-semibold ${estilo.valor}">
                    ${valor}
                </td>
            </tr>
        `;
    });

    actualizarControlesPaginacion(totalPaginas);
}

cargarDatos();