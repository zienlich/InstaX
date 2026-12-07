/** Formata uma data ISO como tempo relativo em pt-BR ("há 5 min"). */
export function timeAgo(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = Date.now() - date.getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'agora mesmo'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 7) return `há ${days} d`
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(date)
}

/** Tempo restante até a expiração de um story ("expira em 3 h"). */
export function expiresIn(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const diffMs = date.getTime() - Date.now()
  if (diffMs <= 0) return 'expirado'
  const hours = Math.floor(diffMs / 3600000)
  if (hours >= 1) return `expira em ${hours} h`
  const minutes = Math.max(1, Math.floor(diffMs / 60000))
  return `expira em ${minutes} min`
}

/** Formata contagens grandes (1.2 mil, 3.4 mi). */
export function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} mi`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace('.', ',')} mil`
  return String(n)
}
