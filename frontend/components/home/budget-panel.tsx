"use client"

import Link from "next/link"
import type { Trip } from "@/types"
import { useTripSummary } from "@/hooks/use-trips"
import { useIsGuest } from "@/hooks/use-is-guest"
import { useI18n } from "@/lib/i18n"
import { formatDayLong, formatMoney, formatMoneyShort, formatMoneyTrim } from "@/lib/format"
import { daysBetween, tripPhase } from "@/lib/trip-dates"
import { cn } from "@/lib/utils"
import { btnPrimary, btnSoft } from "@/components/home/styles"

/** Cuánto queda, a cuánto sale al día y qué se puede hacer con el viaje destacado. */
export function BudgetPanel({ trip, today }: { trip: Trip; today: string }) {
  const { t, locale } = useI18n()
  const isGuest = useIsGuest()
  const { data: summary, isError } = useTripSummary(trip.id)
  const phase = tripPhase(trip, today)

  let figures: React.ReactNode
  if (isError) {
    figures = <p className="text-on-surface-variant">{t("home.summary_error")}</p>
  } else if (!summary) {
    figures = (
      <div className="animate-pulse space-y-3" aria-hidden="true">
        <div className="h-4 w-24 rounded bg-surface-container-high" />
        <div className="h-12 w-56 rounded-xl bg-surface-container-high" />
        <div className="h-3.5 w-full rounded-full bg-surface-container-high" />
      </div>
    )
  } else {
    // El backend serializa los Decimal como texto
    const spent = Number(summary.spent_base)
    const budget = Number(summary.budget_base)
    const currency = summary.currency_base
    const hasBudget = budget > 0
    const left = budget - spent
    const over = hasBudget && left < 0
    const daysLeft = daysBetween(today, trip.end_date) + 1 // hoy cuenta

    const label = !hasBudget ? t("home.spent") : over ? t("home.over") : phase === "past" ? t("home.leftover") : t("home.left")
    const amount = !hasBudget ? spent : Math.abs(left)

    let hint: string | null = null
    if (!hasBudget) hint = t("home.no_budget")
    else if (phase === "active" && !over) {
      hint =
        daysLeft === 1
          ? t("home.last_day")
          : t("home.per_day", { amount: formatMoneyShort(left / daysLeft, currency), date: formatDayLong(trip.end_date, locale) })
    }

    figures = (
      <>
        <p className="text-on-surface-variant">{label}</p>
        <p
          className={cn(
            "mt-0.5 font-headline text-[clamp(40px,4.4vw,56px)] font-extrabold leading-none tracking-tight tabular-nums [overflow-wrap:anywhere]",
            over ? "text-error" : "text-primary",
          )}
        >
          {formatMoney(amount, currency)}
        </p>
        {hint && <p className="mt-2.5 text-[17px] text-on-surface">{hint}</p>}
        {hasBudget && (
          <>
            {/* Decorativa: la frase de debajo dice lo mismo */}
            <div aria-hidden="true" className="mt-[18px] h-3.5 overflow-hidden rounded-full bg-tertiary-fixed">
              <div
                className={cn("h-full", over ? "bg-error" : "bg-primary")}
                style={{ width: `${Math.min((spent / budget) * 100, 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[15px] tabular-nums text-secondary">
              {t("home.spent_of", { spent: formatMoney(spent, currency), budget: formatMoneyTrim(budget, currency) })}
            </p>
          </>
        )}
      </>
    )
  }

  const open = (
    <Link href={`/trips/${trip.id}`} className={cn(btnSoft, "flex-1")}>
      {t("home.open_trip")}
    </Link>
  )

  return (
    <section aria-label={t("home.budget")}>
      {figures}
      <div className="mt-5 flex gap-2.5">
        {isGuest ? (
          open
        ) : phase === "past" ? (
          <>
            <Link href="/trips/new" className={cn(btnPrimary, "flex-[1.3]")}>{t("nav.new_trip")}</Link>
            {open}
          </>
        ) : (
          <>
            <Link href={`/trips/${trip.id}?add=1`} className={cn(btnPrimary, "flex-[1.3]")}>
              <span className="material-symbols-outlined text-xl leading-none" aria-hidden="true">add</span>
              {t("scan.title")}
            </Link>
            {open}
          </>
        )}
      </div>
    </section>
  )
}
