import { resolveMedia } from '../lib/api'

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-xl', xl: 'h-24 w-24 text-3xl' } as const

export function Avatar({
  name,
  avatarUrl,
  size = 'md',
  className = '',
}: {
  name: string
  avatarUrl?: string | null
  size?: keyof typeof SIZES
  className?: string
}) {
  const src = resolveMedia(avatarUrl)
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
  if (src) {
    return (
      <img
        src={src}
        alt={`Foto de ${name}`}
        className={`${SIZES[size]} shrink-0 rounded-full object-cover ${className}`}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={`${SIZES[size]} brand-gradient flex shrink-0 items-center justify-center rounded-full font-bold text-white ${className}`}
    >
      {initials || '?'}
    </span>
  )
}
