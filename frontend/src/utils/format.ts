import dayjs from 'dayjs'

export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

export const fmtDateTime = (s?: string | null) => (s ? dayjs(s).format('DD MMM YYYY, hh:mm A') : '')
export const fmtDate = (s?: string | null) => (s ? dayjs(s).format('DD MMM YYYY') : '')
export const fmtTime = (s?: string | null) => (s ? dayjs(s).format('hh:mm A') : '')

/** "09:00:00" -> "09:00 AM" */
export const fmtLocalTime = (t?: string | null) => (t ? dayjs(`2000-01-01T${t}`).format('hh:mm A') : '')

export const minutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 ? `${m % 60}m` : ''}`.trim() : `${m}m`)

/** First salon photo, or a generated placeholder (no network needed) when the salon has none. */
const PALETTE = [['#8e3b6f', '#d98f5c'], ['#5b4b8a', '#c0587a'], ['#2e6f6a', '#8fc1a9'], ['#7a4b2e', '#e0b36a']]
export const salonPlaceholder = (s: { id: number; name?: string }) => {
  const [a, b] = PALETTE[s.id % PALETTE.length]
  const letter = (s.name ?? 'S').trim().charAt(0).toUpperCase().replace(/[<&>]/g, '')
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='640' height='400'><defs><linearGradient id='g' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='640' height='400' fill='url(#g)'/><text x='320' y='250' font-family='Inter,Arial' font-size='160' font-weight='700' fill='white' fill-opacity='0.85' text-anchor='middle'>${letter}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
export const salonImage = (s: { images?: string[] | null; id: number; name?: string }) =>
  s.images?.find((i) => !!i) ?? salonPlaceholder(s)

/** onError handler: swap a broken photo for the generated placeholder once. */
export const fallbackTo = (src: string) => (e: React.SyntheticEvent<HTMLImageElement>) => {
  if (e.currentTarget.src !== src) e.currentTarget.src = src
}
