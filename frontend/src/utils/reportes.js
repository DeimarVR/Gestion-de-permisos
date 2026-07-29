import * as XLSX from 'xlsx'
import { jsPDF } from 'jspdf'

const TIPO_LABEL = {
  salud: 'Salud / EPS',
  calamidad: 'Calamidad',
  academico: 'Académico',
  laboral: 'Laboral',
  personal: 'Personal',
}

// Exporta la lista de permisos a un archivo Excel (.xlsx)
export function exportarExcel(permisos) {
  const filas = permisos.map((p) => ({
    Código: p.codigo,
    Solicitante: p.nombre,
    Documento: p.documento,
    'Tipo de usuario': p.tipoUsuario,
    'Tipo de permiso': p.tipoLabel || TIPO_LABEL[p.tipo] || p.tipo,
    'Fecha inicio': p.fechaInicio,
    'Fecha fin': p.fechaFin,
    Estado: p.estado,
    'Fecha registro': p.creado,
    'Revisado por': p.revisadoPor || '',
    Motivo: p.motivo || p.descripcion || '',
  }))

  const ws = XLSX.utils.json_to_sheet(filas)
  ws['!cols'] = [
    { wch: 10 }, { wch: 26 }, { wch: 14 }, { wch: 16 }, { wch: 18 },
    { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }, { wch: 24 }, { wch: 50 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Permisos')
  XLSX.writeFile(wb, `Reporte_Permisos_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

// Exporta un informe ejecutivo en PDF con los indicadores principales
export function exportarReportePDF({ totales, kpis, porTipoPermiso }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const M = 48

  doc.setFillColor(57, 169, 0)
  doc.rect(0, 0, W, 84, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  doc.text('SENA · Informe de permisos', M, 44)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text(`Generado el ${new Date().toLocaleDateString('es-CO')}`, M, 64)

  doc.setTextColor(31, 42, 36)
  let y = 130
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('Indicadores generales', M, y)
  y += 26

  const kpiList = [
    ['Total de solicitudes', String(totales.total)],
    ['Aprobadas', String(totales.aprobado)],
    ['Pendientes', String(totales.pendiente)],
    ['Rechazadas', String(totales.rechazado)],
    ['Tasa de aprobación', `${kpis.tasaAprobacion}%`],
    ['Tiempo promedio de respuesta', `${kpis.tiempoRespuesta} días`],
  ]
  doc.setFontSize(11)
  kpiList.forEach(([k, v]) => {
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(74, 87, 80)
    doc.text(k, M, y)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(31, 42, 36)
    doc.text(v, W - M, y, { align: 'right' })
    doc.setDrawColor(230, 235, 230)
    doc.line(M, y + 8, W - M, y + 8)
    y += 28
  })

  y += 14
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text('Distribución por tipo de permiso', M, y)
  y += 24
  doc.setFontSize(11)
  ;(porTipoPermiso || []).forEach((t) => {
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(74, 87, 80)
    doc.text(TIPO_LABEL[t.tipo] || t.tipo, M, y)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(31, 42, 36)
    doc.text(String(t.valor), W - M, y, { align: 'right' })
    doc.line(M, y + 8, W - M, y + 8)
    y += 26
  })

  doc.save(`Informe_Permisos_${new Date().toISOString().slice(0, 10)}.pdf`)
}
