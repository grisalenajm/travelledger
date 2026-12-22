import type { Trip, TripLeg } from "@/types"

/** Icono de Material Symbols por tipo de tramo. */
export const LEG_ICON: Record<string, string> = {
  flight: "flight",
  accommodation: "hotel",
  train: "train",
  bus: "directions_bus",
  ferry: "directions_boat",
  car_rental: "car_rental",
  other: "route",
}

/** Fecha ISO (yyyy-mm-dd) en la que empieza el tramo, o "" si no se conoce. */
export function legDate(leg: TripLeg): string {
  return (leg.departure_local ?? leg.check_in ?? leg.pickup_datetime ?? "").slice(0, 10)
}

/** Viaje cuyas fechas contienen la del tramo (L-D3). */
export function suggestTripForLeg(leg: TripLeg, trips: Trip[]): Trip | undefined {
  const date = legDate(leg)
  if (!date) return undefined
  return trips.find((t) => t.start_date <= date && date <= t.end_date)
}
