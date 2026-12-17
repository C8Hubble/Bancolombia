import { getUsers, updateUser, patchUser } from "./api.js";
import { getSessionUserId } from "./sesion.js";

const formDatosPersonales = document.getElementById("form-datos-personales");
const inputNombre = document.getElementById("nombre");
const inputDocumento = document.getElementById("documento");
const inputFechaNacimiento = document.getElementById("fecha-nacimiento");
const inputCorreo = document.getElementById("correo");
const inputTelefono = document.getElementById("telefono");
const saludoUsuario = document.getElementById("saludo-usuario");
const fechaActual = document.getElementById("fecha-actual");
const perfilNombre = document.getElementById("perfil-nombre");
const perfilAvatar = document.getElementById("perfil-avatar");

const formSeguridad = document.getElementById("form-seguridad");
const inputPasswordActual = document.getElementById("contrasena-actual");
const inputNuevaPassword = document.getElementById("nueva-contrasena");
const inputConfirmarPassword = document.getElementById("confirmar-contrasena");

const botonesTogglePassword = document.querySelectorAll("[data-toggle-password]");
const REGEX_PIN_4_DIGITOS = /^\d{4}$/;

const sessionUserId = getSessionUserId();

let usuarioActual = null;

function rellenarFormularioPerfil(user) {
    if (!user) return;

    inputNombre.value = user.name ?? "";
    inputDocumento.value = user.document ?? "";
    inputFechaNacimiento.value = user.birthDate ?? "";
    inputCorreo.value = user.email ?? "";
    inputTelefono.value = user.phone ?? "";
}

function actualizarEncabezado(user) {
    const nombre = user.name?.trim() || "Usuario";
    const iniciales = nombre
        .split(/\s+/)
        .slice(0, 2)
        .map((parte) => parte[0])
        .join("")
        .toUpperCase();

    if (perfilNombre) perfilNombre.textContent = nombre;
    if (perfilAvatar) perfilAvatar.textContent = iniciales;
    if (saludoUsuario) saludoUsuario.textContent = `Hola, ${nombre}`;
    if (!fechaActual) return;

    const hoy = new Date();
    const fecha = new Intl.DateTimeFormat("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(hoy);
    fechaActual.dateTime = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
    fechaActual.textContent = fecha.charAt(0).toUpperCase() + fecha.slice(1);
}

function limpiarFormularioSeguridad() {
    if (!formSeguridad) return;
    formSeguridad.reset();
}

async function cargarPerfilUsuario(userId) {
    try {
        const users = await getUsers();
        const user = users.find((u) => String(u.id) === String(userId));

        if (!user) {
            throw new Error(`No se encontró el usuario con id ${userId}`);
        }

        usuarioActual = user;
        rellenarFormularioPerfil(usuarioActual);
        actualizarEncabezado(usuarioActual);
    } catch (error) {
        console.error("Error cargando perfil:", error);
    }
}

// Guardar datos personales (PUT)
formDatosPersonales?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!usuarioActual) return;

    const nombre = inputNombre.value.trim();
    const documento = inputDocumento.value.trim();
    const fechaNacimiento = inputFechaNacimiento.value;
    const correo = inputCorreo.value.trim();
    const telefono = inputTelefono.value.trim();

    if (!nombre || !correo || !telefono) {
        await Swal.fire({
            icon: "warning",
            title: "Campos incompletos",
            text: "Completa nombre, correo y teléfono antes de guardar."
        });
        return;
    }

    const result = await Swal.fire({
        title: "¿Quieres guardar los cambios?",
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: "Guardar",
        denyButtonText: "No guardar",
        cancelButtonText: "Cancelar"
    });

    if (result.isConfirmed) {
        const payloadPut = {
            ...usuarioActual,
            name: nombre,
            document: documento || usuarioActual.document,
            birthDate: fechaNacimiento || usuarioActual.birthDate,
            email: correo,
            phone: telefono,
            id: usuarioActual.id
        };

        try {
            const usuarioActualizado = await updateUser(usuarioActual.id, payloadPut);
            usuarioActual = usuarioActualizado;
            rellenarFormularioPerfil(usuarioActual);
            actualizarEncabezado(usuarioActual);

            await Swal.fire("¡Guardado!", "Tus datos personales se actualizaron.", "success");
        } catch (error) {
            console.error("Error al actualizar el perfil:", error);
            await Swal.fire("Error", "No se pudieron guardar los cambios.", "error");
        }
    } else if (result.isDenied) {
        rellenarFormularioPerfil(usuarioActual);
        await Swal.fire("Los cambios no se guardaron", "", "info");
    }
});

// Validar y actualizar contraseña (PATCH)
formSeguridad?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!usuarioActual) return;

    const passwordActual = inputPasswordActual.value;
    const nuevaPassword = inputNuevaPassword.value;
    const confirmarPassword = inputConfirmarPassword.value;

    if (!passwordActual || !nuevaPassword || !confirmarPassword) {
        await Swal.fire({
            icon: "warning",
            title: "Campos incompletos",
            text: "Completa la contraseña actual, la nueva contraseña y su confirmación."
        });
        return;
    }

    if (passwordActual !== String(usuarioActual.password ?? "")) {
        await Swal.fire({
            icon: "error",
            title: "Contraseña incorrecta",
            text: "La contraseña actual no coincide con la registrada."
        });
        return;
    }

    if (!REGEX_PIN_4_DIGITOS.test(nuevaPassword)) {
        await Swal.fire({
            icon: "warning",
            title: "Formato inválido",
            text: "La nueva contraseña debe tener exactamente 4 dígitos numéricos."
        });
        return;
    }

    if (nuevaPassword !== confirmarPassword) {
        await Swal.fire({
            icon: "warning",
            title: "Las contraseñas no coinciden",
            text: "La confirmación debe ser igual a la nueva contraseña."
        });
        return;
    }

    const result = await Swal.fire({
        title: "¿Quieres actualizar la contraseña?",
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: "Actualizar",
        denyButtonText: "No guardar",
        cancelButtonText: "Cancelar"
    });

    if (result.isConfirmed) {
        try {
            const usuarioActualizado = await patchUser(usuarioActual.id, {
                password: nuevaPassword
            });
            usuarioActual = {
                ...usuarioActual,
                ...usuarioActualizado,
                password: nuevaPassword
            };
            limpiarFormularioSeguridad();

            await Swal.fire("¡Actualizada!", "Tu contraseña se cambió correctamente.", "success");
        } catch (error) {
            console.error("Error al actualizar contraseña:", error);
            await Swal.fire("Error", "No se pudo actualizar la contraseña.", "error");
        }
    } else if (result.isDenied) {
        limpiarFormularioSeguridad();
        await Swal.fire("Los cambios no se guardaron", "", "info");
    }
});

// Mostrar / ocultar contraseña en los botones del ojo
botonesTogglePassword.forEach((btn) => {
    btn.addEventListener("click", () => {
        const targetId = btn.dataset.togglePassword;
        const inputPassword = document.getElementById(targetId);
        const iconEye = btn.querySelector(".icon-eye");
        const iconEyeOff = btn.querySelector(".icon-eye-off");

        if (!inputPassword) return;

        const esPassword = inputPassword.type === "password";
        inputPassword.type = esPassword ? "text" : "password";

        iconEye?.classList.toggle("d-none", esPassword);
        iconEyeOff?.classList.toggle("d-none", !esPassword);
    });
});

const userId = getSessionUserId();
if (userId) {
    cargarPerfilUsuario(userId);
} else {
    console.error("No se encontró una sesión de usuario activa.");
}