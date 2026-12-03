# Portafolio | Iara Abigail Chamorro

Portafolio web personal. Frontend en HTML, CSS y JavaScript puro; backend en Node.js + Express para el formulario de contacto (envía el mail con Nodemailer).

## 📁 Estructura

```
├── server.js              # Servidor Express (API /api/contacto + archivos estáticos)
├── package.json
├── .env.example           # Plantilla de variables de entorno
├── .gitignore
└── public/                # Todo lo que ve el visitante
    ├── index.html
    ├── proyectos.html
    ├── contactos.html
    ├── style.css
    ├── script.js
    ├── img/Imgabi.webp
    └── cv/CV-Abigail-Chamorro.pdf   # agregar manualmente
```

## ✨ Funcionalidades

- Diseño oscuro con brillo que sigue al cursor.
- Navegación con scroll suave y sección activa.
- Formulario de contacto con backend: validación, límite de 5 envíos cada 15 minutos por IP y campo trampa (honeypot) anti-bots.
- Seguridad con Helmet (CSP) y sin `innerHTML` en el JavaScript.
- Responsive (mobile y tablet).

## 🚀 Correrlo en local

```bash
npm install
cp .env.example .env     # completá tus datos de SMTP
npm run dev
```

Abrí `http://localhost:3000`. No abras los `.html` con doble clic: el formulario necesita el servidor.

**Gmail:** activá la verificación en 2 pasos y generá una *contraseña de aplicación* en tu cuenta de Google; esa va en `SMTP_PASS`.

## 🌐 Deploy (Render)

1. Subí el proyecto a un repo de GitHub (el `.env` no se sube, está en `.gitignore`).
2. En Render: **New → Web Service** y elegí el repo.
3. Build Command: `npm install` · Start Command: `npm start`.
4. En **Environment** cargá las variables de `.env.example` con tus valores reales, y poné `TRUST_PROXY=1`.
5. Deploy. Cuando termine, probá el formulario desde la URL pública.

## 📌 Pendiente

- [ ] Agregar proyectos reales a la sección "Proyectos"
- [ ] Agregar el CV (`public/cv/`) y descomentar el botón en `index.html`
- [ ] Migración progresiva del frontend a React

---

© 2026 Abigail Chamorro. Todos los derechos reservados.
