import { registrar } from "./api.js";

const formRegistrar = document.getElementById("form-registro");

const nameInput = document.getElementById("name");
const documento = document.getElementById("document");
const date = document.getElementById("date");
const email = document.getElementById("email");
const phone = document.getElementById("phone");
const password = document.getElementById("password");
const btntogglepassword = document.getElementById("btntogglePassword");
const inputPassword = document.getElementById("password");


// Mostrar u ocultar contraseña
btntogglepassword.addEventListener("click", () => {
    const esPassword = inputPassword.type === "password";
    inputPassword.type = esPassword ? "text" : "password";
});


// Función auxiliar para cambiar los estilos del contenedor sin repetir código
function marcarEstado(idContenedor, esValido) {
    const contenedor = document.getElementById(idContenedor);
    if (!esValido) {
        contenedor.classList.remove("text-(--bancolombia-gris)", "border-(--bancolombia-gris)/20");
        contenedor.classList.add("text-red-600", "border-red-600");
    } else {
        contenedor.classList.remove("text-red-600", "border-red-600");
        contenedor.classList.add("border-(--bancolombia-gris)/20", "text-(--bancolombia-gris)");
    }
}

// --- FUNCIONES DE VALIDACIÓN INDIVIDUALES ---

function validarNombre() {
    const esValido = nameInput.value.trim() !== "";
    marcarEstado("nombre", esValido);
    return esValido;
}

function validarDocumento() {
    const valor = documento.value.trim();
    const infoDoc = document.getElementById("infoDocument");

    if (valor === "") {
        marcarEstado("documento", false);
        infoDoc.innerText = "El documento es obligatorio";
        return false;
    }
    if (valor.length < 8) {
        marcarEstado("documento", false);
        infoDoc.innerText = "El documento no puede ser menor de 8 caracteres";
        return false;
    }

    marcarEstado("documento", true);
    infoDoc.innerText = "";
    return true;
}

function validarFecha() {
    const valor = date.value.trim();
    if (valor === "") {
        marcarEstado("fecha", false);
        return false;
    }
    // Separamos año, mes y día para evitar desfases de zona horaria
    const [anio, mes, dia] = valor.split("-").map(Number);
    const fechaNacimiento = new Date(anio, mes - 1, dia);
    // Calculamos la fecha límite (hoy hace exactamente 18 años)
    const hoy = new Date();
    const fechaLimite = new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate());
    // Si nació después de la fecha límite, aún no cumple los 18
    if (fechaNacimiento > fechaLimite) {
        marcarEstado("fecha", false);
        document.getElementById("infoDate").innerText = "Debes ser mayor de 18 años para registrarte";
        return false;
    }
    marcarEstado("fecha", true);
    document.getElementById("infoDate").innerText = "";
    return true;
}


function validarCorreo() {
    const valor = email.value.trim();
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const esValido = regexCorreo.test(valor);
    marcarEstado("correo", esValido);
    return esValido;
}

function validarTelefono() {
    const valor = phone.value.trim();
    const infoPhone = document.getElementById("infoPhone");
    if (valor === "") {
        marcarEstado("telefono", false);
        infoPhone.innerText = "El teléfono es obligatorio";
        return false;
    }
    if (valor.length !== 10) { // En Colombia los celulares tienen 10 dígitos
        marcarEstado("telefono", false);
        infoPhone.innerText = "El número debe tener exactamente 10 dígitos";
        return false;
    }

    marcarEstado("telefono", true);
    infoPhone.innerText = "";
    return true;
}

function validarPassword() {
    const regexPin = /^\d{4}$/;
    const esValido = regexPin.test(password.value);
    marcarEstado("contra", esValido);
    return esValido;
}

// --- EVENTOS EN TIEMPO REAL ---

nameInput.addEventListener("blur", validarNombre);
documento.addEventListener("blur", validarDocumento);
date.addEventListener("blur", validarFecha);
date.addEventListener("change", validarFecha);
email.addEventListener("blur", validarCorreo);
phone.addEventListener("blur", validarTelefono);

// Restricción de solo números en teléfono y clave mientras escribe
phone.addEventListener("input", () => {
    phone.value = phone.value.replace(/\D/g, "").slice(0, 10);
});
password.addEventListener("input", () => {
    password.value = password.value.replace(/\D/g, "").slice(0, 4);
});
password.addEventListener("blur", validarPassword);

// --- ENVÍO DEL FORMULARIO ---
formRegistrar.addEventListener("submit", async (e) => {
    e.preventDefault();
    // Ejecutamos TODAS las validaciones (esto también pinta de rojo los campos que el usuario nunca tocó)
    const nombreOk = validarNombre();
    const docOk = validarDocumento();
    const fechaOk = validarFecha();
    const correoOk = validarCorreo();
    const telOk = validarTelefono();
    const passOk = validarPassword();
    // Si alguno falla, detenemos el envío aquí mismo
    if (!nombreOk || !docOk || !fechaOk || !correoOk || !telOk || !passOk) {
        return;
    }
    // Si todos son true, capturamos los datos y enviamos a la API
    const formData = new FormData(formRegistrar);
    const datosFormulario = Object.fromEntries(formData.entries());
    const nuevoUsuario = {
        name: datosFormulario.name,
        document: datosFormulario.document,
        birthDate: datosFormulario.birthDate || datosFormulario.date, // Asegura que vaya como birthDate
        email: datosFormulario.email,
        phone: datosFormulario.phone,
        password: datosFormulario.password,
        role: "client",                        // Valor por defecto según tu BD
        createdAt: new Date().toISOString()    // Fecha actual en formato "2026-12-14T11:06:00.000Z"
    };
    try {
        const envio = await registrar(nuevoUsuario);
        formRegistrar.reset(); // Limpia el formulario si todo salió bien
        Swal.fire({
            icon: "success",
            title: "¡Registro exitoso!",
            text: "Tu cuenta ha sido creada correctamente",
            confirmButtonText: "Continuar"
        });
    } catch (error) {
        console.error("Error en la petición:", error);
        Swal.fire({
            icon: "error",
            title: "Error al crear usuario",
            text: error.message,
            confirmButtonText: "Entendido"
        });
    }
});
