import { jsPDF } from 'jspdf'
import QRCode from 'qrcode'

const GREEN = [57, 169, 0]
const INK = [31, 42, 36]
const MUTED = [138, 147, 141]

function fmt(fecha) {
  if (!fecha) return '—'
  try {
    return new Date(fecha).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })
  } catch {
    return fecha
  }
}

const ESTADO_LABEL = { aprobado: 'APROBADO', pendiente: 'PENDIENTE', rechazado: 'RECHAZADO' }

// Número de radicado oficial derivado del código.
function radicado(p) {
  const anio = (p.creado ? new Date(p.creado) : new Date()).getFullYear()
  const num = (p.codigo || '').match(/\d+/)?.[0] || '000'
  return `RAD-${anio}-${String(num).padStart(5, '0')}`
}

// Genera un comprobante PDF de la solicitud, con QR de verificación de autenticidad.
export async function exportarPermisoPDF(p) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const M = 48

  // URL de verificación pública (la que codifica el QR)
  const verifyUrl = `${window.location.origin}/verificar/${encodeURIComponent(p.codigo || '')}`
  let qrDataUrl = null
  try {
    qrDataUrl = await QRCode.toDataURL(verifyUrl, { margin: 1, width: 220 })
  } catch {
    qrDataUrl = null
  }

  // Encabezado institucional
  doc.setFillColor(...GREEN)
  doc.rect(0, 0, W, 90, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('SENA', M, 45)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'normal')
  doc.text('Servicio Nacional de Aprendizaje', M, 64)
  doc.setFontSize(10)
  doc.text('Comprobante de solicitud de permiso', M, 79)

  // Código, radicado y estado
  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(`Solicitud ${p.codigo || ''}`, M, 130)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  doc.text(`Radicado oficial: ${radicado(p)}`, M, 147)

  const estado = ESTADO_LABEL[p.estado] || p.estado
  const estadoColor =
    p.estado === 'aprobado' ? [46, 158, 79] : p.estado === 'rechazado' ? [214, 69, 69] : [232, 164, 0]
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...estadoColor)
  doc.text(`Estado: ${estado}`, M, 165)

  // Tabla de datos (dibujada manualmente para no depender del autotable)
  const filas = [
    ['Nombre completo', p.nombre],
    ['Número de documento', p.documento],
    ['Tipo de permiso', p.tipoLabel || p.tipo || '—'],
    ['Solicitante', (p.tipoUsuario || '').charAt(0).toUpperCase() + (p.tipoUsuario || '').slice(1)],
    ['Fecha de inicio', fmt(p.fechaInicio)],
    ['Fecha final', fmt(p.fechaFin)],
    ['Fecha de registro', fmt(p.creado)],
    ['Revisado por', p.revisadoPor || '—'],
  ]

  let y = 185
  doc.setDrawColor(230, 235, 230)
  filas.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...MUTED)
    doc.setFontSize(10)
    doc.text(String(k).toUpperCase(), M, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...INK)
    doc.setFontSize(12)
    doc.text(String(v || '—'), M + 170, y)
    y += 26
    doc.line(M, y - 14, W - M, y - 14)
  })

  // Motivo
  y += 6
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(...MUTED)
  doc.setFontSize(10)
  doc.text('MOTIVO', M, y)
  y += 18
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(...INK)
  doc.setFontSize(11)
  const motivo = doc.splitTextToSize(p.motivo || p.descripcion || '—', W - M * 2)
  doc.text(motivo, M, y)
  y += motivo.length * 15 + 20

  // Adjuntos
  if (p.adjuntos?.length) {
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(...MUTED)
    doc.setFontSize(10)
    doc.text('ADJUNTOS', M, y)
    y += 16
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...INK)
    doc.setFontSize(11)
    p.adjuntos.forEach((a) => {
      doc.text(`• ${a.nombre}`, M, y)
      y += 15
    })
  }

  // QR de verificación (abajo a la derecha)
  const H = doc.internal.pageSize.getHeight()
  if (qrDataUrl) {
    const qrSize = 96
    const qrX = W - M - qrSize
    const qrY = H - 60 - qrSize - 12
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(...INK)
    doc.text('Verifica la autenticidad', qrX + qrSize / 2, qrY - 6, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(...MUTED)
    doc.text('Escanea este código', qrX + qrSize / 2, qrY + qrSize + 12, { align: 'center' })
  }

  // Pie
  doc.setDrawColor(230, 235, 230)
  doc.line(M, H - 60, W - M, H - 60)
  doc.setTextColor(...MUTED)
  doc.setFontSize(9)
  doc.text(
    `Documento generado el ${new Date().toLocaleString('es-CO')} · Plataforma SENA · Gestión de Permisos`,
    M,
    H - 42,
  )

  doc.save(`Permiso_${p.codigo || 'SENA'}.pdf`)
}
