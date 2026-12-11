import { getUsers } from "./api.js";

const inputNombre = document.getElementById("nombre");
const inputDocumento = document.getElementById("documento");
const inputFechaNacimiento = document.getElementById("fecha-nacimiento");
const inputCorreo = document.getElementById("correo");
const inputTelefono = document.getElementById("telefono");

const botonesTogglePassword = document.querySelectorAll("[data-toggle-password]");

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

        rellenarFormularioPerfil(user);
    } catch (error) {
        console.error("Error cargando perfil:", error);
    }
}

// Mostrar / ocultar contraseña en los botones del ojo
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