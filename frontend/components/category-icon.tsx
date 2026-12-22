import { cn } from "@/lib/utils"
import type { Expense } from "@/types"

const CATEGORY: Record<Expense["category"], { icon: string; tone: string }> = {
  Dining: { icon: "restaurant", tone: "bg-tertiary-fixed/70" },
  Lodging: { icon: "hotel", tone: "bg-primary-fixed/60" },
  Transport: { icon: "directions_car", tone: "bg-secondary-container" },
  Culture: { icon: "museum", tone: "bg-tertiary-fixed/70" },
  Shopping: { icon: "shopping_bag", tone: "bg-secondary-container" },
  Health: { icon: "medical_services", tone: "bg-primary-fixed/60" },
  Other: { icon: "receipt_long", tone: "bg-surface-container-highest" },
}

/** Icono de línea de la categoría sobre un cuadro de color suave. Decorativo: el nombre va al lado. */
export function CategoryIcon({ category, className }: { category: Expense["category"]; className?: string }) {
  const { icon, tone } = CATEGORY[category] ?? CATEGORY.Other
  return (
    <span
      aria-hidden="true"
      className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full text-on-surface", tone, className)}
    >
      <span className="material-symbols-outlined text-[22px] leading-none">{icon}</span>
    </span>
  )
}
