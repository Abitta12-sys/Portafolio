'use strict';

require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

// Detrás de un proxy (Render, Railway, etc.) hay que confiar en él
// para que el rate limit vea la IP real del visitante.
if (process.env.TRUST_PROXY === '1') {
    app.set('trust proxy', 1);
}

/* segurity  */
app.disable('x-powered-by');

app.use(
    helmet({
        contentSecurityPolicy: {
            useDefaults: true,
            directives: {
                'script-src': ["'self'"],
                'style-src': ["'self'", 'https://cdnjs.cloudflare.com'],
                'font-src': ["'self'", 'https://cdnjs.cloudflare.com'],
                'img-src': ["'self'", 'data:'],
                'connect-src': ["'self'"],
                'upgrade-insecure-requests': null
            }
        }
    })
);

app.use(express.json({ limit: '10kb' }));

/*email*/
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: process.env.SMTP_SECURE !== 'false',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function limpiar(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}

function validar({ nombre, email, mensaje }) {
    if (nombre.length < 2 || nombre.length > 80) {
        return 'El nombre debe tener entre 2 y 80 caracteres.';
    }
    if (email.length > 120 || !EMAIL_REGEX.test(email)) {
        return 'El email no es válido.';
    }
    if (mensaje.length < 10 || mensaje.length > 2000) {
        return 'El mensaje debe tener entre 10 y 2000 caracteres.';
    }
    return null;
}

/*
 * Envío del mail.
 * Render (plan gratis) bloquea SMTP, así que si existe RESEND_API_KEY se usa
 * la API de Resend por HTTPS. Sin esa variable (en tu compu) se usa SMTP/Gmail.
 */
async function enviarMail({ asunto, texto, replyTo }) {
    const destino = process.env.MAIL_TO || process.env.SMTP_USER;

    if (process.env.RESEND_API_KEY) {
        const respuesta = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from: 'Portafolio <onboarding@resend.dev>',
                to: [destino],
                reply_to: replyTo,
                subject: asunto,
                text: texto
            }),
            signal: AbortSignal.timeout(10000)
        });

        if (!respuesta.ok) {
            throw new Error(`Resend ${respuesta.status}: ${await respuesta.text()}`);
        }
        return;
    }

    await transporter.sendMail({
        from: `"Portafolio" <${process.env.SMTP_USER}>`,
        to: destino,
        replyTo,
        subject: asunto,
        text: texto
    });
}

/*API*/
const contactoLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        ok: false,
        error: 'Demasiados intentos. Probá de nuevo en unos minutos.'
    }
});

app.post('/api/contacto', contactoLimiter, async (req, res) => {
    const body = req.body || {};

    // Honeypot: un bot rellena el campo oculto, una persona no.
    // Respondemos "ok" para no darle pistas.
    if (limpiar(body.web) !== '') {
        return res.json({ ok: true });
    }

    // Se sacan los saltos de línea del nombre para evitar inyección en el asunto.
    const datos = {
        nombre: limpiar(body.nombre).replace(/[\r\n]+/g, ' '),
        email: limpiar(body.email),
        mensaje: limpiar(body.mensaje)
    };

    const error = validar(datos);
    if (error) {
        return res.status(400).json({ ok: false, error });
    }

    try {
        await enviarMail({
            asunto: `Contacto desde el portafolio - ${datos.nombre}`,
            texto: `Nombre: ${datos.nombre}
Email: ${datos.email}

Mensaje:
${datos.mensaje}`,
            replyTo: datos.email
        });

        return res.json({ ok: true });
    } catch (err) {
        console.error('Error enviando el mail:', err.message);
        return res.status(500).json({
            ok: false,
            error: 'No se pudo enviar el mensaje. Probá de nuevo más tarde.'
        });
    }
});

// Cualquier otra ruta /api inexistente
app.use('/api', (req, res) => {
    res.status(404).json({ ok: false, error: 'Ruta no encontrada.' });
});

app.use(express.static(PUBLIC_DIR));

app.use((req, res) => {
    res.status(404).sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// JSON mal formado u otros errores
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
        return res.status(400).json({ ok: false, error: 'Solicitud inválida.' });
    }
    console.error(err);
    res.status(500).json({ ok: false, error: 'Error interno del servidor.' });
});

app.listen(PORT, () => {
    console.log(`Servidor listo en http://localhost:${PORT}`);

    if (process.env.RESEND_API_KEY) {
        console.log('Envío de mails por Resend (API HTTPS).');
    } else {
        transporter.verify().then(
            () => console.log('SMTP configurado correctamente.'),
            (err) => console.warn('Revisá la config SMTP en .env:', err.message)
        );
    }
});