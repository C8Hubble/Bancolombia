import { API_URL } from "./config";

const tabla = document.getElementById('tabla-historial')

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


const movimientos = [
    {
        descripcion: "Transferencia",
        usuario: {
            nombre: "Laura Gómez"
        },
        tipo: "entrada",
        etiqueta: "Transferencia recibida",
        cuenta: "Ahorros **** 2345",
        fecha: "02 dic 2026, 14:20",
        valor: 500000
    },
    {
        descripcion: "Retiro cajero Andino",
        usuario: {
            nombre: "Laura Gómez"
        },
        tipo: "retiro",
        etiqueta: "Retiro",
        cuenta: "Ahorros **** 2345",
        fecha: "01 dic 2026, 18:05",
        valor: -120000
    },
    {
        descripcion: "Pago PSE",
        usuario: {
            nombre: "Laura Gómez"
        },
        tipo: "salida",
        etiqueta: "Transferencia enviada",
        cuenta: "Corriente **** 8810",
        fecha: "30 nov 2026, 09:42",
        valor: -185400
    },
    {
        descripcion: "Depósito nómina quincenal",
        usuario: {
            nombre: "Laura Gómez"
        },
        tipo: "entrada",
        etiqueta: "Depósito",
        cuenta: "Ahorros **** 2345",
        fecha: "28 nov 2026, 08:00",
        valor: 2450000
    }
];

function mostrarMovimientos() {

    tabla.innerHTML = "";

    movimientos.forEach(movimiento => {

        // Obtener el estilo del icono según el tipo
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

        // Formatear el valor en pesos colombianos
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

mostrarMovimientos();