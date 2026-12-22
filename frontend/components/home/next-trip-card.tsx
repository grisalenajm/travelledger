"use client"

import Link from "next/link"
import type { Trip } from "@/types"
import { useT } from "@/lib/i18n"
import { formatDateRange } from "@/lib/format"
import { daysBetween } from "@/lib/trip-dates"
import { cn } from "@/lib/utils"
import { TripCover } from "@/components/home/trip-cover"
import { sectionTitle } from "@/components/home/styles"

export function NextTripCard({ trip, today }: { trip: Trip; today: string }) {
  const t = useT()
  const wait = daysBetween(today, trip.start_date)
  return (
    <section aria-labelledby="despues">
      <h2 id="despues" className={cn(sectionTitle, "flex min-h-[44px] items-center")}>{t("home.next")}</h2>
      <Link
        href={`/trips/${trip.id}`}
        className="mt-1.5 block overflow-hidden rounded-2xl bg-secondary-container/50 text-on-surface transition-colors hover:bg-secondary-container
                   focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <TripCover key={trip.id} trip={trip} className="block h-[150px] w-full" />
        <span className="block px-[18px] pb-4 pt-3.5">
          <span className="block font-headline text-[22px] font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere]">
            {trip.name}
          </span>
          <span className="mt-1 block text-on-surface-variant">
            {formatDateRange(trip.start_date, trip.end_date)},{" "}
            {wait === 1 ? t("home.wait_one") : t("home.wait", { days: wait })}
          </span>
        </span>
      </Link>
    </section>
  )
}
