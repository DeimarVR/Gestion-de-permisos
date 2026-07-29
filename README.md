# SENA · Gestión de Permisos

Plataforma web institucional para la gestión integral de solicitudes de permisos de **aprendices, instructores y personal administrativo** del Servicio Nacional de Aprendizaje (SENA).

Arquitectura **separada y segura**: un frontend (React) que consume una API (Node + Express) protegida, con base de datos PostgreSQL. Pensada para desplegarse en **Vercel** (frontend) y **Render** (backend + base de datos).

```
Gestion de permisos/
├── frontend/     → React + Vite (interfaz)      → se despliega en Vercel
├── backend/      → Node + Express + Prisma (API) → se despliega en Render
└── README.md     → esta guía
```

---

## 🔐 Seguridad implementada

La separación front/back es la primera medida de seguridad: el navegador **nunca** habla directo con la base de datos; todo pasa por una API que valida cada petición. Además:

- **Contraseñas cifradas** con bcrypt (hash + salt, coste 12). Nunca se guardan en texto plano.
- **Autenticación con JWT** firmado; cada petición protegida verifica el token y que la cuenta siga activa.
- **Control de acceso por roles (RBAC)**: aprendiz, instructor, administrativo y admin. Un aprendiz solo ve y crea sus propias solicitudes; los gestores aprueban/rechazan; solo el admin gestiona usuarios y auditoría.
- **Validación y saneamiento** de toda entrada con Zod (tipos, formatos, longitudes) → evita datos corruptos e inyección.
- **Prisma ORM** con consultas parametrizadas → previene inyección SQL.
- **Rate limiting**: límite global y un límite estricto en el login para frenar ataques de fuerza bruta.
- **Cabeceras de seguridad** con Helmet (y cabeceras extra en Vercel: X-Frame-Options, nosniff, etc.).
- **CORS restringido** solo al dominio del frontend.
- **Subida de archivos validada**: solo PDF/PNG/JPG, máx. 5 MB, nombres aleatorios (evita path traversal).
- **Límite de tamaño de payload**, protección contra *HTTP Parameter Pollution* y manejo de errores que no filtra detalles internos.
- **Secretos por variables de entorno** (nunca en el código).
- **Bitácora de auditoría**: registra quién hizo qué, cuándo y desde qué IP.

---

## ✨ Funcionalidades

Sistema para el **personal** del centro (instructores y administrativos). Cada funcionario solicita sus permisos y **solo ve los suyos**; la **directora (admin)** es la única que ve todo y aprueba/rechaza.

- **Login institucional** (acepta correo o número de documento).
- **Panel de control** con indicadores, gráfico de barras por periodo y gráfico circular por estado, con filtros.
- **Nueva solicitud** con **tipos de permiso** (salud, calamidad, académico, laboral, personal) y **reglas** (máximo de días por tipo, no fechas pasadas, sin solapamiento), motivo y **archivos adjuntos**.
- **Gestión de solicitudes**: cada funcionario ve las suyas; la directora ve todas, con búsqueda, filtros, detalle, aprobar y **rechazar con motivo**.
- **Comprobante en PDF** con **radicado oficial** y **código QR de verificación de autenticidad**.
- **Página pública de verificación** (`/verificar/:codigo`) para validar un permiso escaneando el QR, sin iniciar sesión.
- **Reportes e indicadores** (solo directora): tasa de aprobación, tiempo promedio de respuesta, distribución por tipo, con **exportación a Excel y PDF**.
- **Notificaciones** dentro de la app (campana) y por **correo** al aprobar/rechazar (incluye el motivo del rechazo).
- **Mi cuenta**: editar nombre, **foto de perfil** y cambiar contraseña.
- **Calendario de permisos**: vista mensual de los permisos aprobados según el alcance del usuario.
- **Panel de administración de usuarios** (solo directora): crear cuentas del personal, cambiar rol, activar/desactivar.
- **Historial de auditoría** con trazabilidad completa.

---

## 💻 Ejecutar en local

Requisitos: **Node.js 18+** y acceso a una base de datos **PostgreSQL** (local o en la nube — ver Neon abajo).

### 1) Backend

```bash
cd backend
cp .env.example .env          # y edita las variables (DATABASE_URL, JWT_SECRET…)
npm install
npx prisma db push            # crea las tablas en la base (Neon)
npm run seed                  # carga usuarios y datos de ejemplo
npm run dev                   # API en http://localhost:4000
```

Genera un `JWT_SECRET` seguro con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2) Frontend

```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:4000
npm install
npm run dev                   # interfaz en http://localhost:5173
```

### Credenciales de demostración

Contraseña para todos: **`Sena.2025*`**

| Rol                    | Correo                        |
| ---------------------- | ----------------------------- |
| Directora (admin)      | `admin@sena.edu.co`           |
| Instructor             | `instructor@sena.edu.co`      |
| Instructor             | `diana.torres@sena.edu.co`    |
| Administrativo         | `administrativo@sena.edu.co`  |

---

## 🚀 Despliegue (Vercel + Render)

### Paso 0 — Sube el proyecto a GitHub

Crea un repositorio y sube esta carpeta completa.

### Paso 1 — Base de datos (Neon, gratis)

1. Entra a **neon.tech** y crea un proyecto PostgreSQL.
2. Copia la **connection string** (empieza por `postgresql://…?sslmode=require`).

> Alternativa: si usas el `render.yaml` incluido, Render crea la base de datos automáticamente y no necesitas Neon.

### Paso 2 — Backend en Render

1. En **render.com** → **New +** → **Blueprint** y conecta tu repositorio (Render detecta `backend/render.yaml`).
   - O bien: **New +** → **Web Service**, con `Root Directory = backend`,
     Build: `npm install && npx prisma generate && npx prisma db push`,
     Start: `npm run start`.
2. Configura las variables de entorno:
   - `DATABASE_URL` → tu cadena de Neon (o la de la base de Render).
   - `JWT_SECRET` → una cadena larga y aleatoria.
   - `CORS_ORIGIN` y `FRONTEND_URL` → la URL de tu frontend en Vercel (paso 3).
   - (Opcional) `SMTP_*` para activar correos reales.
3. Tras el primer deploy, ejecuta el seed una vez desde la **Shell** de Render:
   `npm run seed`
4. Verifica: abre `https://TU-API.onrender.com/api/health` → debe responder `{"status":"ok"}`.

### Paso 3 — Frontend en Vercel

1. En **vercel.com** → **Add New** → **Project**, importa el repo.
2. **Root Directory** = `frontend` (Vercel detecta Vite y el `vercel.json`).
3. Variable de entorno: `VITE_API_URL` = la URL de tu API en Render.
4. Deploy. Copia la URL final y pégala en `CORS_ORIGIN`/`FRONTEND_URL` del backend (paso 2) y re-despliega el backend.

> **Nota:** en el plan gratuito de Render el servicio "duerme" tras inactividad; la primera petición puede tardar ~30 s en despertar. Para una demo en vivo, entra a la API 1 minuto antes.

---

## 🧱 Tecnologías

**Frontend:** React 18, Vite, React Router, Recharts, jsPDF, Lucide.
**Backend:** Node, Express, Prisma, PostgreSQL, JWT, bcrypt, Zod, Helmet, Multer, Nodemailer.

---

## 🗺️ Siguientes mejoras sugeridas

Ideas para llevarlo aún más lejos: refresh tokens con cookies httpOnly, verificación de correo en el registro, recuperación de contraseña, doble factor (2FA) para administradores, almacenamiento de adjuntos en un bucket (S3/Cloudinary) en lugar de disco, y pruebas automatizadas + CI/CD.
