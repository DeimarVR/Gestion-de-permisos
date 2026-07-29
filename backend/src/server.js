import { createApp } from './app.js'
import { env } from './config/env.js'
import { prisma } from './lib/prisma.js'
import { bootstrap } from './bootstrap.js'

const app = createApp()

const server = app.listen(env.port, async () => {
  console.log(`\n  SENA · Permisos API`)
  console.log(`  Entorno:  ${env.nodeEnv}`)
  console.log(`  Escuchando en el puerto ${env.port}`)
  console.log(`  Health:   /api/health\n`)
  // En producción asegura que existan las cuentas iniciales
  await bootstrap()
})

// Cierre ordenado
async function shutdown(signal) {
  console.log(`\n${signal} recibido. Cerrando…`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
