"use client"

import Link from "next/link"
import type { Trip } from "@/types"
import { useT } from "@/lib/i18n"
import { formatDateRange, formatDay } from "@/lib/format"
import { daysBetween, tripPhase } from "@/lib/trip-dates"
import { TripCover } from "@/components/home/trip-cover"

export function TripHero({ trip, today }: { trip: Trip; today: string }) {
  const t = useT()
  const phase = tripPhase(trip, today)
  const wait = daysBetween(today, trip.start_date)
  const status =
    phase === "active"
      ? t("home.day_of", {
          day: daysBetween(trip.start_date, today) + 1,
          total: daysBetween(trip.start_date, trip.end_date) + 1,
        })
      : phase === "upcoming"
        ? wait === 1 ? t("home.starts_tomorrow") : t("home.starts_in", { days: wait })
        : t("home.ended_on", { date: formatDay(trip.end_date) })

  return (
    <Link
      href={`/trips/${trip.id}`}
      className="relative -mx-4 flex min-h-[270px] flex-col justify-end overflow-hidden bg-primary text-white
                 focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-primary-fixed
                 min-[900px]:mx-0 min-[900px]:min-h-[500px] min-[900px]:rounded-[20px]"
    >
      <TripCover key={trip.id} trip={trip} className="absolute inset-0 h-full w-full" />
      {/* Velo: el texto se lee sobre cualquier foto */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,30,42,0)_22%,rgba(0,30,42,.66)_58%,rgba(0,30,42,.88)_92%)]"
      />
      <span className="relative block px-4 py-[18px] min-[900px]:p-10">
        <span className="block font-semibold">{status}</span>
        <h1 className="mt-1 font-headline text-[clamp(34px,5vw,68px)] font-extrabold leading-[1.18] tracking-tight line-clamp-3 [overflow-wrap:anywhere]">
          {trip.name}
        </h1>
        <span className="mt-0.5 block text-[17px]">{formatDateRange(trip.start_date, trip.end_date)}</span>
      </span>
    </Link>
  )
}
