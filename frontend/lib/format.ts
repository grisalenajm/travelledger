// Formatos comunes de dinero y fechas (L-D15, L-D16). Un solo sitio para toda la app.

const LOCALE = "es-ES"

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]

/** «1.290,40 €»; en otra moneda con su símbolo («12,50 US$»). Cae a «12,50 XYZ» si el código no es válido. */
export function formatMoney(amount: number | string, currency: string): string {
  const n = Number(amount)
  if (!isFinite(n)) return `– ${currency}`
  try {
    return new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      useGrouping: "always", // es-ES no separa los millares de cuatro cifras por defecto
    }).format(n)
  } catch {
    return `${n.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" })} ${currency}`
  }
}

/** «1.500 €»: quita los céntimos cuando son cero. */
export function formatMoneyTrim(amount: number | string, currency: string): string {
  return formatMoney(amount, currency).replace(/,00(?=\D|$)/, "")
}

/** «35 €» desde 10; por debajo, con céntimos. Redondea hacia abajo: es dinero que se puede gastar. */
export function formatMoneyShort(amount: number, currency: string): string {
  if (Math.abs(amount) < 10) return formatMoney(amount, currency)
  return formatMoneyTrim(Math.floor(amount), currency)
}

/** Importe sin símbolo: «1.290,40». Útil cuando la moneda se muestra aparte. */
export function formatNumber(amount: number | string): string {
  return Number(amount).toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" })
}

function parseIso(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  return { y, m, d }
}

function todayIso(): string {
  const t = new Date()
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
}

/** «18 dic» (año solo si no es el actual). */
export function formatDay(iso: string): string {
  const { y, m, d } = parseIso(iso)
  const base = `${d} ${MONTHS[m - 1]}`
  return y === new Date().getFullYear() ? base : `${base} ${y}`
}

/** «28 de diciembre», en el idioma de la interfaz. */
export function formatDayLong(iso: string, locale: string): string {
  const { y, m, d } = parseIso(iso)
  return new Date(y, m - 1, d).toLocaleDateString(locale, { day: "numeric", month: "long" })
}

/** «Hoy», «Ayer» o «18 dic». */
export function formatRelativeDay(iso: string): string {
  const today = todayIso()
  if (iso.slice(0, 10) === today) return "Hoy"
  const { y, m, d } = parseIso(today)
  const yesterday = new Date(y, m - 1, d - 1)
  const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`
  if (iso.slice(0, 10) === yIso) return "Ayer"
  return formatDay(iso)
}

/** «18–28 dic 2026», «28 dic – 3 ene 2027», con año solo cuando hace falta. */
export function formatDateRange(startIso: string, endIso: string): string {
  const a = parseIso(startIso)
  const b = parseIso(endIso)
  const current = new Date().getFullYear()
  if (a.y === b.y && a.m === b.m) {
    const tail = a.d === b.d ? `${a.d}` : `${a.d}–${b.d}`
    return `${tail} ${MONTHS[a.m - 1]}${a.y !== current ? ` ${a.y}` : ""}`
  }
  if (a.y === b.y) {
    return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]}${a.y !== current ? ` ${a.y}` : ""}`
  }
  return `${a.d} ${MONTHS[a.m - 1]} ${a.y} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`
}

/** «Viernes 18 dic». */
export function formatLongDay(iso: string): string {
  const { y, m, d } = parseIso(iso)
  const weekday = new Date(y, m - 1, d).toLocaleDateString(LOCALE, { weekday: "long" })
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${d} ${MONTHS[m - 1]}`
}
