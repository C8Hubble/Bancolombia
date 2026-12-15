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

export async function registrar(nuevoUsuario) {
    const respuestaUsuario = await fetch(`${API_URL}/users`)
    if (!respuestaUsuario.ok) {
        throw new Error("No se pudo conectar con el servidor");
    }
    const usuarios = await respuestaUsuario.json();
    const documentoExiste = usuarios.some(
        (u) => u.document === nuevoUsuario.document
    );
    if (documentoExiste) {
        throw new Error("Este número de documento ya se encuentra registrado");
    }
    const respuestaRegistro = await fetch(`${API_URL}/users`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(nuevoUsuario)
        });
        const data = await respuestaRegistro.json();
        
        if (!respuestaRegistro.ok){
            throw new Error(data.message || "Error al registrar usuario");
        }
        return data
}
