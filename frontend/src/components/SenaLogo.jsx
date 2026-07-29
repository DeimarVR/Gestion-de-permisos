// Emblema institucional (marca de estilo SENA — verde + acento amarillo)
export default function SenaLogo({ size = 40, rounded = 12 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="SENA"
    >
      <rect width="64" height="64" rx={rounded} fill="#39A900" />
      <path
        d="M17 34c0-8 5-13 12-13 3 0 5.5 1 7.5 2.6l-3.2 5.2c-1.1-1-2.3-1.4-3.9-1.4-3 0-5 2.2-5 6s2 6 5 6c1.7 0 3-.6 4.1-1.7l3.2 5.2c-2 1.7-4.6 2.8-7.6 2.8-7 0-12-5-12-11.7z"
        fill="#fff"
      />
      <circle cx="45" cy="21" r="6.5" fill="#FDC300" />
      <rect x="17" y="47" width="30" height="4" rx="2" fill="#fff" opacity="0.9" />
    </svg>
  )
}
