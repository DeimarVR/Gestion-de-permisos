# ---------- Backend SENA Permisos ----------
FROM node:20-alpine

WORKDIR /app

# Instala dependencias
COPY package*.json ./
COPY prisma ./prisma
RUN npm install --omit=dev && npx prisma generate

# Copia el resto del código
COPY . .

ENV NODE_ENV=production
EXPOSE 4000

# Aplica migraciones y arranca
CMD npx prisma migrate deploy && node src/server.js
