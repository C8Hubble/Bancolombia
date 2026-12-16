if (!sessionStorage.getItem('sesionSucursal')) {
    window.location.href = '../pages/login.html'
}

const btn_cerrarSesion = document.getElementById("logout-btn")

btn_cerrarSesion.addEventListener("click", () => {
    sessionStorage.removeItem('sesionSucursal');
    window.location.href = '../index.html'
})