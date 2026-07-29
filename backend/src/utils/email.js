import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

let transporter = null

if (env.smtp.host && env.smtp.user) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.port === 465,
    auth: { user: env.smtp.user, pass: env.smtp.pass },
  })
}

// Envía un correo. Si no hay SMTP configurado, lo registra en consola (modo demo).
export async function sendMail({ to, subject, html, text }) {
  if (!transporter) {
    console.log(`[MAIL:simulado] Para: ${to} · Asunto: ${subject}`)
    return { simulated: true }
  }
  try {
    await transporter.sendMail({ from: env.smtp.from, to, subject, html, text })
    return { sent: true }
  } catch (err) {
    console.error('[MAIL] Error al enviar:', err.message)
    return { error: err.message }
  }
}

const ESTADO_TEXT = {
  aprobado: 'APROBADA ✅',
  rechazado: 'RECHAZADA ❌',
}

export function permisoEstadoEmail({ nombre, codigo, estado, fechaInicio, fechaFin }) {
  const estadoTxt = ESTADO_TEXT[estado] || estado
  const color = estado === 'aprobado' ? '#2e9e4f' : '#d64545'
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #e6ebe6;border-radius:12px;overflow:hidden">
    <div style="background:#39a900;padding:20px 24px;color:#fff">
      <h2 style="margin:0;font-size:18px">SENA · Gestión de Permisos</h2>
    </div>
    <div style="padding:24px">
      <p>Hola <b>${nombre}</b>,</p>
      <p>Tu solicitud de permiso <b>${codigo}</b> ha sido
        <b style="color:${color}">${estadoTxt}</b>.</p>
      <p style="font-size:14px;color:#4a5750">
        Periodo: ${fechaInicio} al ${fechaFin}
      </p>
      <a href="${env.frontendUrl}" style="display:inline-block;margin-top:12px;background:#39a900;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px">
        Ver en la plataforma
      </a>
      <p style="margin-top:24px;font-size:12px;color:#8a938d">
        Servicio Nacional de Aprendizaje (SENA) · Este es un mensaje automático.
      </p>
    </div>
  </div>`
  return { subject: `Solicitud ${codigo} ${estadoTxt}`, html }
}
