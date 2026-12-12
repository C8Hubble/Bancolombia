import { getUsers, updateUser } from "./api.js";

const formDatosPersonales = document.getElementById("form-datos-personales");
const inputNombre = document.getElementById("nombre");
const inputDocumento = document.getElementById("documento");
const inputFechaNacimiento = document.getElementById("fecha-nacimiento");
const inputCorreo = document.getElementById("correo");
const inputTelefono = document.getElementById("telefono");

const botonesTogglePassword = document.querySelectorAll("[data-toggle-password]");

let usuarioActual = null;

function rellenarFormularioPerfil(user) {
    if (!user) return;

    inputNombre.value = user.name ?? "";
    inputDocumento.value = user.document ?? "";
    inputFechaNacimiento.value = user.birthDate ?? "";
    inputCorreo.value = user.email ?? "";
    inputTelefono.value = user.phone ?? "";
}

async function cargarPerfilUsuario(userId = 1) {
    try {
        const users = await getUsers();
        const user = users.find((u) => String(u.id) === String(userId));

        if (!user) {
            throw new Error(`No se encontró el usuario con id ${userId}`);
        }

        usuarioActual = user;
        rellenarFormularioPerfil(usuarioActual);
    } catch (error) {
        console.error("Error cargando perfil:", error);
    }
}

formDatosPersonales?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!usuarioActual) return;

    const nombre = inputNombre.value.trim();
    const documento = inputDocumento.value.trim();
    const fechaNacimiento = inputFechaNacimiento.value;
    const correo = inputCorreo.value.trim();
    const telefono = inputTelefono.value.trim();

    if (!nombre || !correo || !telefono) {
        console.warn("Completa nombre, correo y teléfono antes de guardar.");
        return;
    }

    const payloadPut = {
        ...usuarioActual,
        name: nombre,
        document: documento || usuarioActual.document,
        birthDate: fechaNacimiento || usuarioActual.birthDate,
        email: correo,
        phone: telefono
    };

    try {
        const usuarioActualizado = await updateUser(usuarioActual.id, payloadPut);
        usuarioActual = usuarioActualizado;
        rellenarFormularioPerfil(usuarioActual);
        console.log("Perfil actualizado con PUT:", usuarioActual);
    } catch (error) {
        console.error("Error al actualizar el perfil:", error);
    }
});

// Mostrar / ocultar contraseña en los botones del ojo (sin validar ni actualizar contraseña)
botonesTogglePassword.forEach((btn) => {
    btn.addEventListener("click", () => {
        const targetId = btn.dataset.togglePassword;
        const inputPassword = document.getElementById(targetId);
        const icon = btn.querySelector("i");

        if (!inputPassword) return;

        const esPassword = inputPassword.type === "password";
        inputPassword.type = esPassword ? "text" : "password";

        if (icon) {
            icon.classList.toggle("bi-eye", !esPassword);
            icon.classList.toggle("bi-eye-slash", esPassword);
        }
    });
});

cargarPerfilUsuario(1);