import { login } from "./api.js";

const formulario = document.getElementById("form-login");
const inputEmail = document.getElementById("email");
const inputPassword = document.getElementById("password");
const btntogglepassword = document.getElementById("btntogglePassword");
const mensajeError = document.getElementById("mensaje-error");
const btnSubmit = formulario.querySelector('button[type="submit"]');



// Mostrar u ocultar contraseña
btntogglepassword.addEventListener("click", () => {
    const esPassword = inputPassword.type === "password";
    inputPassword.type = esPassword ? "text" : "password";
});



// Enviar formulario
formulario.addEventListener("submit", async (e) => {
    e.preventDefault();

    mensajeError.textContent = "";


    const email = inputEmail.value.trim();
    const password = inputPassword.value.trim();

    // Validar campos vacíos
    if (!email || !password) {
        Swal.fire({
            icon: 'error',
            title: 'Campos incompletos',
            text: 'Por favor, llena todos los campos obligatorios.',
            confirmButtonText: 'Entendido'
        });
        return;
    }

    try {
        btnSubmit.disabled = true;
        const datosUsuario = await login(email, password);
        const session = {
            ...datosUsuario,
            id: String(datosUsuario.id),
            userId: String(datosUsuario.id),
        };
        sessionStorage.setItem("sesionSucursal", JSON.stringify(datosUsuario));
        localStorage.setItem("bankSession", JSON.stringify(session));
        localStorage.setItem("bankUserId", session.userId);
        Swal.fire({
            icon: "success",
            title: "¡Bienvenido!",
        });

        window.location.href = "./dashboard.html";
    } catch (error) {
        console.error("Error en la petición:", error);
        Swal.fire({
            icon: "error",
            title: "Error al iniciar sesión",
            text: "Usuario o contraseña incorrecta",
            confirmButtonText: "Entendido"
        });
    } finally {
        btnSubmit.disabled = false;
    }
});
