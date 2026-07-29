import { api } from '../services/api.js'

function initials(nombre = '') {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
}

// Muestra la foto de perfil si existe; si no, las iniciales.
export default function Avatar({ nombre, avatarUrl, size = 38 }) {
  const src = avatarUrl ? (avatarUrl.startsWith('http') ? avatarUrl : `${api.base}${avatarUrl}`) : null
  const style = { width: size, height: size, fontSize: size * 0.36 }

  if (src) {
    return (
      <img
        src={src}
        alt={nombre || 'Avatar'}
        className="avatar avatar-img"
        style={{ ...style, objectFit: 'cover' }}
      />
    )
  }
  return (
    <div className="avatar" style={style}>
      {initials(nombre)}
    </div>
  )
}
