import Link from "next/link"
import { useT } from "@/lib/i18n"
import type { Expense } from "@/types/index"
import { formatMoney, formatRelativeDay } from "@/lib/format"
import { Badge } from "@/components/ui/badge"

const CATEGORY_EMOJI: Record<Expense["category"], string> = {
  Dining: "🍽️",
  Lodging: "🏨",
  Transport: "✈️",
  Culture: "🎭",
  Shopping: "🛍️",
  Health: "💊",
  Other: "📌",
}

interface ExpenseCardProps {
  expense: Expense
  currencyBase: string
  /** Destino al pulsar la tarjeta (un toque abre el gasto). */
  href: string
}

export function ExpenseCard({ expense, currencyBase, href }: ExpenseCardProps) {
  const t = useT()
  const showBase = expense.currency !== currencyBase

  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl bg-surface-container-lowest px-4 py-3 shadow-editorial min-h-[56px]
                 hover:bg-surface-container transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span className="text-2xl leading-none select-none" aria-hidden="true">
        {CATEGORY_EMOJI[expense.category]}
      </span>

      <div className="min-w-0 flex-1">
        {expense.is_draft && (
          <span className="inline-flex items-center gap-1 bg-tertiary-fixed text-tertiary
                           px-2 py-0.5 rounded-full text-[10px] font-bold uppercase
                           tracking-wider mb-1">
            <span className="material-symbols-outlined text-[10px]">pending</span>
            Pendiente
          </span>
        )}
        <p className="text-sm font-medium text-on-surface truncate">
          {expense.description || t(`expenses.categories.${expense.category}`)}
        </p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-xs text-on-surface-variant">{formatRelativeDay(expense.date)}</span>
          {!expense.billable && <Badge variant="warning">personal</Badge>}
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-on-surface tabular-nums">
          {formatMoney(expense.amount, expense.currency)}
        </p>
        {showBase && (
          <p className="text-xs text-on-surface-variant tabular-nums">
            {formatMoney(expense.amount_base, currencyBase)}
          </p>
        )}
      </div>

      <span className="material-symbols-outlined text-base text-on-surface-variant/50" aria-hidden="true">
        chevron_right
      </span>
    </Link>
  )
}
