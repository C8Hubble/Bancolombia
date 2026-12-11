import {
    getAccounts,
    getUsers,
    getTransactions
} from "./api.js";


const tabla = document.getElementById("tabla-historial");

const filtroCuenta = document.getElementById("filtro-cuenta");
const filtroTipo = document.getElementById("filtro-tipo");
const filtroPersona = document.getElementById("filtro-persona");

const fechaDesde = document.getElementById("fecha-desde-filtro");
const fechaHasta = document.getElementById("fecha-hasta-filtro");

let movimientos = [];
let movimientosFiltrados = [];


const btnLimpiarFiltros = document.getElementById("btn-limpiar-filtros");

btnLimpiarFiltros.addEventListener("click", () => {

    // Restablecer los filtros
    filtroCuenta.value = "";
    filtroTipo.value = "";
    filtroPersona.value = "";

    fechaDesde.value = "";
    fechaHasta.value = "";

    // Recuperar todos los movimientos
    movimientosFiltrados = [...movimientos];

    // Actualizar la tabla
    mostrarMovimientos();

});

async function cargarDatos() {

    try {

        const [cuentas, usuarios, transacciones] = await Promise.all([
            getAccounts(),
            getUsers(),
            getTransactions()
        ]);

        // Convertir los datos en movimientos que entienda nuestra tabla
        movimientos = adaptarMovimientos(transacciones, cuentas, usuarios);

        movimientosFiltrados = [...movimientos];

        // Cargar las opciones de los filtros
        cargarFiltroCuentas(cuentas);
        cargarFiltroPersonas(usuarios);

        // Mostrar todos los movimientos inicialmente
        mostrarMovimientos();

    } catch (error) {

        console.error("Error al cargar el historial:", error.message);

    }
}

function adaptarMovimientos(transacciones, cuentas, usuarios) {

    return transacciones.map(transaccion => {

        const cuenta = cuentas.find(
            cuenta => cuenta.id === transaccion.accountId
        );

        const usuario = usuarios.find(
            usuario => usuario.id === cuenta?.userId
        );

        return {

            id: transaccion.id,

            accountId: transaccion.accountId,

            userId: usuario?.id,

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

    cuentas.forEach(cuenta => {

        filtroCuenta.innerHTML += `
            <option value="${cuenta.id}">
                ${cuenta.number}
            </option>
        `;

    });

}

function cargarFiltroPersonas(usuarios) {

    usuarios.forEach(usuario => {

        filtroPersona.innerHTML += `
            <option value="${usuario.id}">
                ${usuario.name}
            </option>
        `;

    });

}

function aplicarFiltros() {

    const cuentaSeleccionada = filtroCuenta.value;
    const tipoSeleccionado = filtroTipo.value;
    const personaSeleccionada = filtroPersona.value;

    const desde = fechaDesde.value;
    const hasta = fechaHasta.value;

    movimientosFiltrados = movimientos.filter(movimiento => {

        // Filtrar por cuenta
        const coincideCuenta = !cuentaSeleccionada ||
            movimiento.accountId == cuentaSeleccionada;

        // Filtrar por tipo
        const coincideTipo = !tipoSeleccionado ||
            movimiento.tipoOriginal === tipoSeleccionado;

        // Filtrar por persona
        const coincidePersona = !personaSeleccionada ||
            movimiento.userId == personaSeleccionada;

        // Filtrar por fecha desde
        const fechaMovimiento = movimiento.fechaOriginal.slice(0, 10);

        const coincideDesde = !desde ||
            fechaMovimiento >= desde;

        // Filtrar por fecha hasta
        const coincideHasta = !hasta ||
            fechaMovimiento <= hasta;

        return coincideCuenta &&
            coincideTipo &&
            coincidePersona &&
            coincideDesde &&
            coincideHasta;

    });

    mostrarMovimientos();
}


filtroCuenta.addEventListener("change", aplicarFiltros);

filtroTipo.addEventListener("change", aplicarFiltros);

filtroPersona.addEventListener("change", aplicarFiltros);

fechaDesde.addEventListener("change", aplicarFiltros);

fechaHasta.addEventListener("change", aplicarFiltros);




async function cargarMovimientos(accountId) {

    try {

        const transacciones = await getTransactionsByAccount(accountId);

        movimientos = adaptarMovimientos(transacciones);

        mostrarMovimientos();

    } catch (error) {

        console.error("Error al cargar el historial:", error.message);

    }

}




const iconosMovimiento = {
    transferencia: {
        icono: "bi-arrow-up-right",
        fondo: "bg-danger-subtle",
        color: "text-danger",
        texto: "Transferencia enviada",
        colorTexto: "text-danger"
    },

    deposito: {
        icono: "bi-arrow-down-left",
        fondo: "bg-success-subtle",
        color: "text-success",
        texto: "Depósito",
        colorTexto: "text-success"
    },

    retiro: {
        icono: "bi-cash",
        fondo: "bg-secondary-subtle",
        color: "text-secondary",
        texto: "Retiro",
        colorTexto: "text-secondary"
    }
};


// const movimientos = [
//     {
//         descripcion: "Transferencia",
//         usuario: {
//             nombre: "Laura Gómez"
//         },
//         tipo: "entrada",
//         etiqueta: "Transferencia recibida",
//         cuenta: "Ahorros **** 2345",
//         fecha: "02 dic 2026, 14:20",
//         valor: 500000
//     },
//     {
//         descripcion: "Retiro cajero Andino",
//         usuario: {
//             nombre: "Laura Gómez"
//         },
//         tipo: "retiro",
//         etiqueta: "Retiro",
//         cuenta: "Ahorros **** 2345",
//         fecha: "01 dic 2026, 18:05",
//         valor: -120000
//     },
//     {
//         descripcion: "Pago PSE",
//         usuario: {
//             nombre: "Laura Gómez"
//         },
//         tipo: "salida",
//         etiqueta: "Transferencia enviada",
//         cuenta: "Corriente **** 8810",
//         fecha: "30 nov 2026, 09:42",
//         valor: -185400
//     },
//     {
//         descripcion: "Depósito nómina quincenal",
//         usuario: {
//             nombre: "Laura Gómez"
//         },
//         tipo: "entrada",
//         etiqueta: "Depósito",
//         cuenta: "Ahorros **** 2345",
//         fecha: "28 nov 2026, 08:00",
//         valor: 2450000
//     }
// ];

function mostrarMovimientos() {

    tabla.innerHTML = "";

    movimientosFiltrados.forEach(movimiento => {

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

}

cargarDatos();
