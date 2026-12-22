"use client"

import Link from "next/link"
import type { Expense, Trip } from "@/types"
import { useExpenses } from "@/hooks/use-expenses"
import { useTripSummary } from "@/hooks/use-trips"
import { useT } from "@/lib/i18n"
import { formatDay, formatMoney } from "@/lib/format"
import { daysBetween } from "@/lib/trip-dates"
import { CategoryIcon } from "@/components/category-icon"
import { sectionTitle } from "@/components/home/styles"

const DAYS = 2
const PER_DAY = 4

/** Los dos últimos días con gastos. El total del día suma todos, aunque solo se listen cuatro. */
function groupByDay(expenses: Expense[], today: string): [string, Expense[]][] {
  // Una reserva con fecha futura no es un «último gasto», salvo que no haya otra cosa
  const done = expenses.filter((e) => e.date.slice(0, 10) <= today)
  const days = new Map<string, Expense[]>()
  for (const e of done.length > 0 ? done : expenses) {
    const day = e.date.slice(0, 10)
    days.set(day, [...(days.get(day) ?? []), e])
  }
  return Array.from(days).sort(([a], [b]) => b.localeCompare(a)).slice(0, DAYS)
}

function ExpenseRow({ expense, currencyBase }: { expense: Expense; currencyBase: string }) {
  const t = useT()
  const category = t(`expenses.categories.${expense.category}`)
  const notes = [
    category,
    !expense.billable && t("home.personal"),
    expense.is_draft && t("home.to_review"),
  ].filter(Boolean)

  return (
    <Link
      href={`/trips/${expense.trip_id}/expenses/${expense.id}`}
      className="-mx-2 flex min-h-[64px] items-center gap-3.5 rounded-xl px-2 py-2.5 transition-colors hover:bg-surface-container
                 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <CategoryIcon category={expense.category} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-on-surface">{expense.description || category}</span>
        <span className="block text-sm text-secondary">{notes.join(", ")}</span>
      </span>
      <span className="shrink-0 text-right tabular-nums">
        <span className="block font-headline text-[17px] font-bold text-on-surface">
          {formatMoney(expense.amount_base, currencyBase)}
        </span>
        {expense.currency !== currencyBase && (
          <span className="block text-sm text-secondary">{formatMoney(expense.amount, expense.currency)}</span>
        )}
      </span>
    </Link>
  )
}

export function RecentExpenses({ trip, today }: { trip: Trip; today: string }) {
  const t = useT()
  const { data: expenses, isError } = useExpenses(trip.id)
  const { data: summary, isError: summaryError } = useTripSummary(trip.id)
  const failed = isError || summaryError
  const days = expenses && summary ? groupByDay(expenses, today) : null

  function dayLabel(day: string): string {
    const ago = daysBetween(day, today)
    if (ago === 0) return t("home.today")
    if (ago === 1) return t("home.yesterday")
    return formatDay(day)
  }

  return (
    <section aria-labelledby="ultimos-gastos">
      <div className="flex items-center justify-between gap-4">
        <h2 id="ultimos-gastos" className={sectionTitle}>{t("home.recent")}</h2>
        {!!days?.length && (
          <Link href={`/trips/${trip.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-primary underline underline-offset-4">
            {t("home.see_all")}
          </Link>
        )}
      </div>

      {failed && <p className="mt-2 text-on-surface-variant">{t("home.expenses_error")}</p>}
      {!failed && !days && (
        <div className="mt-4 animate-pulse space-y-3" aria-hidden="true">
          {[1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl bg-surface-container-high" />)}
        </div>
      )}
      {!failed && days?.length === 0 && <p className="mt-2 text-on-surface-variant">{t("home.no_expenses")}</p>}

      {!failed && summary && !!days?.length && (
        <div className="grid grid-cols-1 gap-x-10 min-[900px]:grid-cols-2">
          {days.map(([day, list]) => (
            <div key={day} className="min-w-0">
              <h3 className="flex justify-between gap-4 pb-1 pt-3.5 text-[15px] font-semibold tabular-nums text-on-surface-variant">
                <span>{dayLabel(day)}</span>
                <span>{formatMoney(list.reduce((sum, e) => sum + Number(e.amount_base), 0), summary.currency_base)}</span>
              </h3>
              {list.slice(0, PER_DAY).map((e) => (
                <ExpenseRow key={e.id} expense={e} currencyBase={summary.currency_base} />
              ))}
              {list.length > PER_DAY && (
                <p className="py-2 text-[15px] text-secondary">{t("home.more_that_day", { count: list.length - PER_DAY })}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
