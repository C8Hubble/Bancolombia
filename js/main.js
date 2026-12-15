// Interacciones de demostración de la landing page.
document.addEventListener('DOMContentLoaded', () => {
    // Inicializa los iconos Lucide.
    if (window.lucide) lucide.createIcons();

    const menuToggle = document.getElementById('menu-toggle');
    const navLinks = document.getElementById('nav-links');

    // Menú hamburguesa: abre/cierra y se cierra al seleccionar una sección.
    menuToggle.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('open');
        menuToggle.setAttribute('aria-expanded', String(isOpen));
        menuToggle.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
        menuToggle.innerHTML = isOpen ? '<i data-lucide="x"></i>' : '<i data-lucide="menu"></i>';
        if (window.lucide) lucide.createIcons();
    });

    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            navLinks.classList.remove('open');
            menuToggle.setAttribute('aria-expanded', 'false');
            menuToggle.setAttribute('aria-label', 'Abrir menú');
            menuToggle.innerHTML = '<i data-lucide="menu"></i>';
            if (window.lucide) lucide.createIcons();
        });
    });

    // Aparición progresiva de elementos al entrar en pantalla.
    const revealItems = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revealItems.forEach(item => observer.observe(item));
    } else {
        revealItems.forEach(item => item.classList.add('is-visible'));
    }

    // El acordeón usa <details>; se mantiene una pregunta abierta a la vez.
    const faqItems = document.querySelectorAll('.faq-item');
    faqItems.forEach(item => {
        item.addEventListener('toggle', () => {
            if (item.open) {
                faqItems.forEach(other => {
                    if (other !== item) other.open = false;
                });
            }
        });
    });

    // Botón para volver al inicio.
    const backToTop = document.getElementById('back-to-top');
    const updateBackToTop = () => backToTop.classList.toggle('visible', window.scrollY > 500);
    window.addEventListener('scroll', updateBackToTop, { passive: true });
    updateBackToTop();
    backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Validación local: no se envían datos a ningún servidor.
    const form = document.getElementById('contact-form');
    const feedback = document.getElementById('form-feedback');
    form.addEventListener('submit', event => {
        event.preventDefault();
        feedback.textContent = '';
        feedback.className = 'form-feedback';

        if (!form.checkValidity()) {
            form.reportValidity();
            feedback.textContent = 'Revisa los campos e ingresa información válida para continuar.';
            feedback.classList.add('error');
            return;
        }

        const name = document.getElementById('full-name').value.trim();
        feedback.textContent = `¡Gracias, ${name}! Tu mensaje fue validado en esta demostración. No se envió al banco.`;
        feedback.classList.add('success');
        form.reset();
    });
});
