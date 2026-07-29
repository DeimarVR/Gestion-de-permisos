import { useEffect } from 'react'
import { CheckCircle2, XCircle, Info } from 'lucide-react'

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(onClose, 3200)
    return () => clearTimeout(t)
  }, [toast, onClose])

  if (!toast) return null
  const Icon = toast.type === 'success' ? CheckCircle2 : toast.type === 'danger' ? XCircle : Info
  return (
    <div className={`toast ${toast.type || ''}`} role="status">
      <Icon size={19} />
      {toast.msg}
    </div>
  )
}
