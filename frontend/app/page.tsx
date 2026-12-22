"use client"

import Link from "next/link"
import { useTrips } from "@/hooks/use-trips"
import { useIsGuest } from "@/hooks/use-is-guest"
import { useT } from "@/lib/i18n"
import { pickHomeTrips, todayIso } from "@/lib/trip-dates"
import { cn } from "@/lib/utils"
import { TripHero } from "@/components/home/trip-hero"
import { BudgetPanel } from "@/components/home/budget-panel"
import { PendingLegCard } from "@/components/home/pending-leg-card"
import { RecentExpenses } from "@/components/home/recent-expenses"
import { NextTripCard } from "@/components/home/next-trip-card"
import { btnPrimary } from "@/components/home/styles"

const FRAME = "mx-auto w-full max-w-[1440px] px-4 min-[900px]:px-[clamp(16px,4vw,56px)]"

function HomeSkeleton() {
  return (
    <main className={cn(FRAME, "animate-pulse min-[900px]:pt-2")} aria-busy="true">
      <div className="grid gap-x-12 gap-y-6 min-[900px]:grid-cols-[minmax(0,1fr)_340px]">
        <div className="-mx-4 h-[270px] bg-surface-container-high min-[900px]:mx-0 min-[900px]:h-[500px] min-[900px]:rounded-[20px]" />
        <div className="space-y-3 min-[900px]:pt-2">
          <div className="h-4 w-24 rounded bg-surface-container-high" />
          <div className="h-12 w-56 rounded-xl bg-surface-container-high" />
          <div className="h-3.5 w-full rounded-full bg-surface-container-high" />
        </div>
      </div>
    </main>
  )
}

function HomeMessage({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <main className={cn(FRAME, "py-16 min-[900px]:py-28")}>
      <h1 className="max-w-[16ch] font-headline text-4xl font-extrabold leading-tight tracking-tight text-primary min-[900px]:text-6xl">
        {title}
      </h1>
      <p className="mb-7 mt-3 max-w-[46ch] text-[17px] text-on-surface-variant">{text}</p>
      {children}
    </main>
  )
}

export default function HomePage() {
  const t = useT()
  const isGuest = useIsGuest()
  const { data: trips, isError, refetch } = useTrips()
  const today = todayIso()

  if (!trips) {
    if (!isError) return <HomeSkeleton />
    return (
      <HomeMessage title={t("home.error_title")} text={t("home.error_text")}>
        <button type="button" onClick={() => refetch()} className={btnPrimary}>{t("home.retry")}</button>
      </HomeMessage>
    )
  }

  const { featured, next } = pickHomeTrips(trips, today)
  if (!featured) {
    return isGuest ? (
      <HomeMessage title={t("trips.empty")} text={t("home.empty_guest")} />
    ) : (
      <HomeMessage title={t("home.empty_title")} text={t("home.empty_text")}>
        <Link href="/trips/new" className={btnPrimary}>{t("trips.create_first")}</Link>
      </HomeMessage>
    )
  }

  // Móvil: una columna en este orden. Desde 900 px: foto y gastos a la izquierda, cifras, aviso y siguiente a la derecha.
  return (
    <main
      className={cn(
        FRAME,
        "grid grid-cols-1 gap-y-6 pb-6",
        "min-[900px]:grid-cols-[minmax(0,1fr)_340px] min-[900px]:grid-rows-[auto_1fr_auto] min-[900px]:gap-x-12 min-[900px]:gap-y-7 min-[900px]:pb-9 min-[900px]:pt-2",
      )}
    >
      <div className="grid min-w-0 min-[900px]:row-span-2">
        <TripHero trip={featured} today={today} />
      </div>
      <div className="min-w-0 min-[900px]:col-start-2 min-[900px]:pt-2">
        <BudgetPanel trip={featured} today={today} />
      </div>
      <div className="min-w-0 empty:hidden min-[900px]:col-start-2 min-[900px]:row-start-2">
        <PendingLegCard trips={trips} />
      </div>
      <div className="min-w-0 min-[900px]:col-start-1 min-[900px]:row-start-3">
        <RecentExpenses trip={featured} today={today} />
      </div>
      {next && (
        <div className="min-w-0 min-[900px]:col-start-2 min-[900px]:row-start-3">
          <NextTripCard trip={next} today={today} />
        </div>
      )}
    </main>
  )
}
