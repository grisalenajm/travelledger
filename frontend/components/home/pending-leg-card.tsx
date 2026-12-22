"use client"

import Link from "next/link"
import type { Trip, TripLeg } from "@/types"
import { useAssignLeg, usePendingLegs } from "@/hooks/use-trip-legs"
import { useIsGuest } from "@/hooks/use-is-guest"
import { toast } from "@/hooks/use-toast"
import { useT } from "@/lib/i18n"
import { formatDay } from "@/lib/format"
import { legDate, suggestTripForLeg } from "@/lib/legs"
import { btnNotice, btnNoticeText } from "@/components/home/styles"

function legTitle(leg: TripLeg, t: (key: string) => string): string {
  const route = [leg.origin, leg.destination].filter(Boolean).join(" → ")
  const mode = t(`legs.modes.${leg.mode}`)
  const what =
    leg.mode === "accommodation"
      ? leg.accommodation_name ?? mode
      : leg.mode === "car_rental"
        ? [mode, leg.rental_company].filter(Boolean).join(" ")
        : [mode, route].filter(Boolean).join(" ")
  const date = legDate(leg)
  return date ? `${what}, ${formatDay(date)}` : what
}

/** Un tramo importado sin viaje. Primero los que encajan por fechas: se resuelven con un toque. */
export function PendingLegCard({ trips }: { trips: Trip[] }) {
  const t = useT()
  const isGuest = useIsGuest()
  const { data: legs = [] } = usePendingLegs()
  const assign = useAssignLeg()

  if (legs.length === 0) return null
  const leg = legs.find((l) => suggestTripForLeg(l, trips)) ?? legs[0]
  const trip = suggestTripForLeg(leg, trips)
  const rest = legs.length - 1

  function accept(target: Trip) {
    assign.mutate(
      { legId: leg.id, tripId: target.id },
      {
        onSuccess: () => toast.success(t("home.leg_added", { trip: target.name })),
        onError: () => toast.error(t("home.leg_error")),
      },
    )
  }

  return (
    <section aria-label={t("nav.pending")} className="rounded-2xl bg-tertiary-fixed/70 px-5 py-[18px] text-tertiary">
      <h2 className="text-[17px] font-semibold [overflow-wrap:anywhere]">{legTitle(leg, t)}</h2>
      <p className="mt-1 text-[15px]">
        {leg.source?.startsWith("email") && `${t("home.leg_by_email")} `}
        {trip ? t("home.leg_question", { trip: trip.name }) : t("home.leg_no_match")}
      </p>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {isGuest ? (
          <Link href="/legs/pending" className={btnNotice}>{t("home.leg_view")}</Link>
        ) : trip ? (
          <>
            <button type="button" onClick={() => accept(trip)} disabled={assign.isPending} className={btnNotice}>
              {t("home.leg_yes")}
            </button>
            <Link href="/legs/pending" className={btnNoticeText}>{t("home.leg_other")}</Link>
          </>
        ) : (
          <Link href="/legs/pending" className={btnNotice}>{t("home.leg_choose")}</Link>
        )}
      </div>
      {rest > 0 && (
        <Link href="/legs/pending" className="mt-1 inline-flex min-h-[44px] items-center text-[15px] font-semibold underline underline-offset-4">
          {rest === 1 ? t("home.leg_more_one") : t("home.leg_more", { count: rest })}
        </Link>
      )}
    </section>
  )
}
