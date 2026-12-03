'use strict';

document.addEventListener('DOMContentLoaded', () => {
    const navLinks = Array.from(
        document.querySelectorAll('nav a[href^="#"]')
    );

    const internalLinks = Array.from(
        document.querySelectorAll('a[href^="#"]')
    );

    const sections = Array.from(
        document.querySelectorAll('main section[id]')
    );

    const glow = document.querySelector('.glow');

    const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    /*
     * Obtiene el destino de cada enlace.
     * Si el destino no existe, se asigna una sección alternativa.
     */
    function getTarget(link) {
        const href = link.getAttribute('href');

        if (!href || href === '#') {
            return null;
        }

        const id = href.substring(1);
        const existingTarget = document.getElementById(id);

        if (existingTarget) {
            return existingTarget;
        }

        return null;
    }

    /*
     * Desplazamiento suave hacia un elemento.
     */
    function scrollToTarget(target) {
        if (!target) {
            return;
        }

        target.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
        });
    }

    /*
     * Control de enlaces internos.
     */
    internalLinks.forEach((link) => {
        link.addEventListener('click', (event) => {
            const target = getTarget(link);

            if (!target) {
                return;
            }

            event.preventDefault();
            scrollToTarget(target);

            /*
             * Si el enlace es el botón de contacto,
             * enfocamos el primer enlace disponible.
             */
            if (link.id === 'btnContacto') {
                const firstContact = document.querySelector(
                    '.social a, a[href^="mailto:"]'
                );

                if (firstContact) {
                    setTimeout(() => {
                        firstContact.focus();
                    }, prefersReducedMotion ? 0 : 500);
                }
            }
        });
    });

    /*
     * Marca el enlace de navegación activo.
     */
    function setActiveLink(sectionId) {
        navLinks.forEach((link) => {
            const isActive =
                link.getAttribute('href') === `#${sectionId}`;

            link.classList.toggle('active', isActive);
        });
    }

    /*
     * Detecta la sección visible mientras el usuario hace scroll.
     */
    if ('IntersectionObserver' in window && sections.length > 0) {
        const observer = new IntersectionObserver(
            (entries) => {
                const visibleSections = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort(
                        (a, b) =>
                            b.intersectionRatio - a.intersectionRatio
                    );

                if (visibleSections.length > 0) {
                    setActiveLink(visibleSections[0].target.id);
                }
            },
            {
                threshold: [0.2, 0.4, 0.6],
                rootMargin: '-15% 0px -55% 0px'
            }
        );

        sections.forEach((section) => observer.observe(section));
    } else {
        /*
         * Alternativa para navegadores antiguos.
         */
        window.addEventListener(
            'scroll',
            () => {
                let currentSection = 'inicio';

                sections.forEach((section) => {
                    const sectionTop = section.offsetTop - 200;

                    if (window.scrollY >= sectionTop) {
                        currentSection = section.id;
                    }
                });

                setActiveLink(currentSection);
            },
            { passive: true }
        );
    }

    /*
     * Efecto de brillo que sigue el movimiento del cursor.
     */
    if (glow && !prefersReducedMotion) {
        let animationFrame;

        glow.style.pointerEvents = 'none';

        document.addEventListener(
            'pointermove',
            (event) => {
                cancelAnimationFrame(animationFrame);

                animationFrame = requestAnimationFrame(() => {
                    glow.style.left = `${event.clientX}px`;
                    glow.style.top = `${event.clientY}px`;
                });
            },
            { passive: true }
        );
    }

    /*
     * Mejora de seguridad para enlaces que abren nuevas pestañas.
     */
    document
        .querySelectorAll('a[target="_blank"]')
        .forEach((link) => {
            const currentRel = link.getAttribute('rel') || '';
            const relValues = new Set(currentRel.split(' ').filter(Boolean));

            relValues.add('noopener');
            relValues.add('noreferrer');

            link.setAttribute('rel', Array.from(relValues).join(' '));
        });

    /*
     * Formulario de contacto: envía los datos al backend (/api/contacto).
     * Los mensajes se muestran con textContent (nunca innerHTML).
     */
    const contactForm = document.getElementById('contactForm');

    if (contactForm) {
        const status = document.getElementById('formStatus');
        const submitBtn = contactForm.querySelector('button[type="submit"]');

        const showStatus = (texto, tipo) => {
            status.textContent = texto;
            status.className = `form-status ${tipo}`;
        };

        contactForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const datos = Object.fromEntries(new FormData(contactForm));

            submitBtn.disabled = true;
            showStatus('Enviando...', '');

            try {
                const respuesta = await fetch('/api/contacto', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                const resultado = await respuesta.json().catch(() => ({}));

                if (respuesta.ok && resultado.ok) {
                    contactForm.reset();
                    showStatus('¡Mensaje enviado! Te respondo a la brevedad.', 'ok');
                } else {
                    showStatus(
                        resultado.error || 'No se pudo enviar el mensaje. Probá de nuevo.',
                        'error'
                    );
                }
            } catch (error) {
                showStatus('No se pudo conectar con el servidor. Probá de nuevo más tarde.', 'error');
            } finally {
                submitBtn.disabled = false;
            }
        });
    }

    /*
     * Estado inicial de la navegación.
     */
    setActiveLink('inicio');
});
