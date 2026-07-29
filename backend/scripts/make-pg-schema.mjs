// Deriva un esquema PostgreSQL a partir del esquema SQLite (schema.prisma).
// Así se mantiene UNA sola fuente de verdad: se edita solo schema.prisma
// y en el build de producción se genera automáticamente schema.pg.prisma.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const src = resolve(__dirname, '../prisma/schema.prisma')
const out = resolve(__dirname, '../prisma/schema.pg.prisma')

let schema = readFileSync(src, 'utf8')

if (!/provider\s*=\s*"sqlite"/.test(schema)) {
  console.error('✖ No se encontró provider = "sqlite" en schema.prisma')
  process.exit(1)
}

schema =
  '// ARCHIVO GENERADO automáticamente por scripts/make-pg-schema.mjs — no editar a mano.\n' +
  '// Fuente: prisma/schema.prisma\n\n' +
  schema.replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"')

writeFileSync(out, schema)
console.log('✔ Generado prisma/schema.pg.prisma (PostgreSQL) desde schema.prisma')
