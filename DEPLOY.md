# 🚀 Guía de despliegue — SENA · Gestión de Permisos

Arquitectura de producción:

```
Usuario ──► Vercel (frontend React)  ──►  Render (API Node)  ──►  Render PostgreSQL
              HTTPS/CDN                      HTTPS                   misma red
```

- **Frontend** → Vercel (sitio estático de Vite).
- **Backend** → Render (Web Service Node).
- **Base de datos** → Render PostgreSQL (la crea el blueprint automáticamente).

> En local sigues usando **SQLite** (sin cambios). En el build de Render se deriva
> solo un esquema PostgreSQL a partir de `schema.prisma`, así mantienes una única
> fuente de verdad.

---

## Paso 0 — Subir el proyecto a GitHub

Si aún no lo has hecho, en la raíz del proyecto:

```bash
git init
git add .
git commit -m "SENA · Gestión de Permisos"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/gestion-permisos.git
git push -u origin main
```

Verifica que **NO** se suban los `.env` ni `node_modules` (ya están en `.gitignore`).

---

## Paso 1 — Backend + base de datos en Render

1. Entra a **render.com** y regístrate (puedes usar tu cuenta de GitHub).
2. **New +** → **Blueprint**.
3. Conecta tu repositorio. Render detectará el archivo `backend/render.yaml` y te
   mostrará **dos recursos**: el Web Service `sena-permisos-api` y la base
   `sena-permisos-db`. Dale **Apply**.
4. Render creará la base PostgreSQL y desplegará la API. En el build:
   - deriva el esquema PostgreSQL,
   - crea las tablas (`prisma db push`),
   - al arrancar, crea las cuentas iniciales (la directora podrá entrar).
5. Cuando termine, copia la **URL del servicio** (algo como
   `https://sena-permisos-api.onrender.com`).
6. Verifica que responde: abre `https://TU-API.onrender.com/api/health` →
   debe devolver `{"status":"ok"}`.

> Las variables `JWT_SECRET` y `DATABASE_URL` las genera/conecta Render solo.
> `CORS_ORIGIN` y `FRONTEND_URL` las pondremos en el Paso 3.

---

## Paso 2 — Frontend en Vercel

1. Entra a **vercel.com** y regístrate (con GitHub).
2. **Add New… → Project** e importa el mismo repositorio.
3. En la configuración del proyecto:
   - **Root Directory**: `frontend`
   - Framework: **Vite** (se detecta solo, junto con `vercel.json`).
4. En **Environment Variables** agrega:
   - `VITE_API_URL` = la URL de tu API en Render (del Paso 1).
5. **Deploy**. Al terminar, copia la **URL** del sitio
   (algo como `https://sena-permisos.vercel.app`).

---

## Paso 3 — Conectar los dos (CORS)

Por seguridad, la API solo acepta peticiones desde tu dominio de Vercel.

1. Vuelve a Render → tu servicio `sena-permisos-api` → **Environment**.
2. Agrega/edita:
   - `CORS_ORIGIN` = la URL de Vercel (sin barra final), p. ej.
     `https://sena-permisos.vercel.app`
   - `FRONTEND_URL` = la misma URL.
3. Guarda. Render **redesplegará** el backend automáticamente.

---

## Paso 4 — Probar

1. Abre la URL de Vercel.
2. Inicia sesión como **directora**: `admin@sena.edu.co` / `Sena.2025*`.
3. Crea una solicitud como instructor, apruébala como directora, descarga el PDF y
   escanea el QR → debe abrir la página pública de verificación.

---

## Buenas prácticas aplicadas

- **Secretos por variables de entorno** (nunca en el código). `JWT_SECRET` se genera
  aleatorio en Render.
- **CORS restringido** solo al dominio del frontend.
- **HTTPS** en todo (lo dan Vercel y Render).
- **Cabeceras de seguridad** (Helmet), **rate limiting**, validación de entrada y
  contraseñas cifradas (bcrypt) — ya en el código.
- **Migración controlada** de la base en cada despliegue.
- **Front y back separados** y desplegados de forma independiente.

---

## ⚠️ Cosas a tener en cuenta (plan gratuito)

- **El backend "duerme" tras ~15 min de inactividad.** La primera petición puede
  tardar ~30–50 s en despertar. Para una demo en vivo, abre la API 1 minuto antes.
- **Archivos subidos (fotos/adjuntos) son temporales.** El disco de Render se borra
  en cada redespliegue. Para la demo funciona; para producción real conviene mover
  los archivos a almacenamiento en la nube (Cloudinary o S3). Dilo y lo agregamos.
- **La base gratuita de Render** tiene límites de tamaño y caduca a los 90 días si no
  se actualiza; suficiente para demos y pruebas.

---

## 🔁 Actualizar la app

Cada vez que hagas `git push` a `main`, **Vercel y Render redepliegan solos**.
No hay que hacer nada más.
