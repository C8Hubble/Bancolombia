import { API_URL } from "./config.js";

export async function getAccountsByUser(userId) {
    const res = await fetch(`${API_URL}/accounts?userId=${userId}`);
    if (!res.ok) throw new Error("No se pudieron cargar las cuentas");
    return res.json();
}

export async function login(email, password) {
    const res = await fetch(
        `${API_URL}/users?email=${encodeURIComponent(email)}`
    );
    if (!res.ok) {
        throw new Error("No se pudo conectar con el servidor");
    }
    const usuarios = await res.json();

    // Validar correo y contraseña
    const usuarioValido = usuarios.find(
        (u) => u.email === email && u.password === password
    );
    if (!usuarioValido) {
        throw new Error("Correo o contraseña incorrectos");
    }
    // Retornar información del usuario
    return {
        id: usuarioValido.id,
        name: usuarioValido.name,
        email: usuarioValido.email
    };
}

export async function registrar(params) {
    
}
