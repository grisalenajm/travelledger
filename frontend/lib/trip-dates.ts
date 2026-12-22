import type { Trip } from "@/types"

// Cálculos de fechas de viaje sobre cadenas ISO (yyyy-mm-dd), en la hora local del navegador.

export function todayIso(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

/** Días naturales de `from` a `to`. UTC para que el cambio de hora no reste un día. */
export function daysBetween(from: string, to: string): number {
  const utc = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

export type TripPhase = "active" | "upcoming" | "past"

export function tripPhase(trip: Trip, today: string): TripPhase {
  if (trip.start_date > today) return "upcoming"
  return trip.end_date < today ? "past" : "active"
}

export interface HomeTrips {
  /** Viaje que abre la portada: el que está en curso, si no el próximo, si no el último. */
  featured: Trip | null
  /** Siguiente viaje futuro distinto del destacado. */
  next: Trip | null
}

/** Por fechas, nunca por `status` (CLAUDE.md). Con dos en curso gana el que empezó más tarde. */
export function pickHomeTrips(trips: Trip[], today: string): HomeTrips {
  const byPhase = (phase: TripPhase) => trips.filter((t) => tripPhase(t, today) === phase)
  const active = byPhase("active").sort((a, b) => b.start_date.localeCompare(a.start_date))
  const upcoming = byPhase("upcoming").sort((a, b) => a.start_date.localeCompare(b.start_date))
  const past = byPhase("past").sort((a, b) => b.end_date.localeCompare(a.end_date))
  const featured = active[0] ?? upcoming[0] ?? past[0] ?? null
  return { featured, next: upcoming.find((t) => t.id !== featured?.id) ?? null }
}
