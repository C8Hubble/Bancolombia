import { obtenerDatosUsuario, obtenerMovimientosDeCuentas, obtenerPerfilUsuario } from "./api.js";
function configurarEventos() {
    // 1. Botón de ocultar/mostrar saldos
    const btnToggle = document.getElementById('toggle-balance-btn');
    const iconToggle = document.getElementById('toggle-balance-icon');

    btnToggle?.addEventListener('click', () => {
        const oculto = btnToggle.getAttribute('aria-pressed') === 'true';
        const nuevoEstado = !oculto;

        btnToggle.setAttribute('aria-pressed', String(nuevoEstado));
        iconToggle.textContent = nuevoEstado ? 'visibility_off' : 'visibility';

        const elementosSaldo = [
            document.getElementById('total-balance-value'),
            ...document.querySelectorAll('.account-balance')
        ];

        elementosSaldo.forEach(el => {
            if (el) el.textContent = nuevoEstado ? '••••••••' : el.dataset.balance;
        });
    });
}


const obtenerIniciales = (nombreCompleto) => {
    return nombreCompleto
        .split(' ')
        .map(palabra => palabra[0])
        .join('')
        .substring(0, 2)
        .toUpperCase();
};

const formatearCOP = (valor) => {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(Math.abs(valor));
};

const formatearFechaCorta = (fechaISO) => {
    const fecha = new Date(`${fechaISO}T00:00:00`);
    return fecha.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' });
};

function validarUsuario() {
    const usuarioJSON = sessionStorage.getItem('sesionSucursal');
    if (!usuarioJSON) {
        window.location.href = '../pages/login.html';
        return null;
    }
    return JSON.parse(usuarioJSON);
}

function pintarDatos(usuario) {
    document.getElementById('Nombre').textContent = usuario.name;
    document.getElementById('nombre-saludo').textContent = usuario.name.split(' ')[0];

    //iniciales
    const avatarSpan = document.querySelector('.avatar span');
    if (avatarSpan) avatarSpan.textContent = obtenerIniciales(usuario.name);

    const fecha = document.getElementById('fecha-actual');
    if (fecha) {
        fecha.textContent = new Date().toLocaleDateString('es-CO', {
            weekday: 'long', day: 'numeric', month: 'long'
        });
    }
}

function pintarCuentaySaldo(cuentas) {
    const listaCuenta = document.querySelector('section[aria-labelledby="accounts-heading"] ul');
    const saldoTotalE = document.querySelector('section[aria-labelledby="hero-balance-label"] data');

    listaCuenta.innerHTML = '';
    let saldoTotal = 0;

    const nombresTipoCuenta = {
        savings: 'Cuenta de Ahorros',
        checking: 'Cuenta Corriente'
    };
    cuentas.forEach(cuenta => {
        const balanceNumerico = Number(cuenta.balance) || 0;
        saldoTotal += balanceNumerico;
        const idElementoSaldo = cuenta.type === 'saving' ? 'saving-balance-value' : 'checking-balance-value';
        const saldoFormateado = formatearCOP(cuenta.balance)

        const ultimos4 = cuenta.number.slice(-4);
        const tituloCuenta = `${nombresTipoCuenta[cuenta.type] || 'Cuenta'} **** ${ultimos4}`;
        const estadoTexto = cuenta.status === 'active' ? 'Activa' : 'Inactiva';

        const li = document.createElement('li');
        li.innerHTML = `
        <article class="h-full min-h-[108px] bg-surface-container border border-outline rounded-lg p-4 lg:p-gutter-lg shadow-[0_2px_10px_rgba(44,42,41,0.04)] flex flex-col justify-between gap-4">
            <header class="flex items-center justify-between gap-gutter-sm">
            <h3 class="font-title text-title-md text-on-surface tabular-nums">${tituloCuenta}</h3>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0">
                <span class="w-1.5 h-1.5 rounded-full bg-success" aria-hidden="true"></span>
                ${estadoTexto}
            </span>
            </header>
            <div>
            <p class="font-body text-body-sm text-on-surface-variant">Saldo disponible</p>
            <data id="${idElementoSaldo}" value="${cuenta.balance}" data-balance="${saldoFormateado}"
                class="account-balance font-headline text-headline-lg text-on-surface tabular-nums block">${saldoFormateado}</data>
            </div>
        </article>
        `;
        listaCuenta.appendChild(li);
    });

    const totalFormateado = `${formatearCOP(saldoTotal)} COP`;
    saldoTotalE.setAttribute('value', saldoTotal);
    saldoTotalE.dataset.balance = totalFormateado;
    saldoTotalE.textContent = totalFormateado;
}

function pintarMovimientos(movimientos) {
    const listaMovimientosEl = document.querySelector('section[aria-labelledby="recent-activity-heading"] ol');
    listaMovimientosEl.innerHTML = '';

    if (movimientos.length === 0) {
        listaMovimientosEl.innerHTML = `<li class="px-4 py-6 text-center text-body-md text-on-surface-variant">No tienes movimientos recientes.</li>`;
        return;
    }

    // Configuración visual según el 'type' en tu db.json
    const configTipos = {
        deposit: { icono: 'bi-arrow-down-left', esIngreso: true },
        transfer_in: { icono: 'bi-arrow-down-left', esIngreso: true },
        withdrawal: { icono: 'bi-cash', esIngreso: false },
        transfer: { icono: 'bi-send', esIngreso: false },
        payment: { icono: 'bi-lightning-charge', esIngreso: false }
    };

    movimientos.forEach(mov => {
        const config = configTipos[mov.type] || { icono: 'bi-receipt', esIngreso: mov.amount >= 0 };
        const claseColorFondo = config.esIngreso ? 'bg-success-container text-success' : 'bg-error-container text-error';
        const claseColorTexto = config.esIngreso ? 'text-success' : 'text-error';
        const signo = config.esIngreso ? '+' : '-';

        const li = document.createElement('li');
        li.dataset.transactionId = `tx-${mov.id}`;
        li.dataset.transactionType = mov.type;
        li.className = 'flex items-center justify-between gap-3 px-4 py-4 lg:px-gutter-lg hover:bg-surface-container-low transition-colors';

        li.innerHTML = `
        <div class="flex items-center gap-gutter-md min-w-0">
            <span class="w-10 h-10 rounded-full ${claseColorFondo} flex items-center justify-center shrink-0" aria-hidden="true">
            <i class="bi ${config.icono}"></i>
            </span>
            <div class="min-w-0">
            <p class="font-label text-label-lg text-on-surface truncate">${mov.description}</p>
            <time datetime="${mov.date}" class="font-body text-body-sm text-on-surface-variant tabular-nums block">
                ${formatearFechaCorta(mov.date)}
            </time>
            </div>
        </div>
        <data value="${mov.amount}" class="font-label text-label-lg ${claseColorTexto} tabular-nums shrink-0">
            ${signo}${formatearCOP(mov.amount)}
        </data>
        `;
        listaMovimientosEl.appendChild(li);
    });
}

async function init() {
    const usuario = validarUsuario();
    if (!usuario) return;

    pintarDatos(usuario);
    configurarEventos();

    try {
        // 1. Primero traemos las cuentas del usuario
        const cuentas = await obtenerDatosUsuario(usuario.id);
        pintarCuentaySaldo(cuentas);

        // 2. Extraemos los IDs de esas cuentas y traemos sus movimientos
        const idsCuentas = cuentas.map(cuenta => cuenta.id);
        const movimientos = await obtenerMovimientosDeCuentas(idsCuentas);
        pintarMovimientos(movimientos);

    } catch (error) {
        console.error('Error cargando el dashboard:', error);
    }
}

await init();
