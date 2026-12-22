"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { useT } from "@/lib/i18n"
import { useActiveTrip } from "@/hooks/use-trips"
import { usePendingLegs } from "@/hooks/use-trip-legs"
import { useIsGuest } from "@/hooks/use-is-guest"

// ─── Tabs (keys de traducción) ─────────────────────────────────────────────

const LEFT_TABS = [
  { href: "/", icon: "home", key: "nav.home" },
  { href: "/trips", icon: "luggage", key: "nav.trips" },
]
// Ajustes eliminado del bottom nav — accesible desde el avatar en TopBar
const RIGHT_TABS = [
  { href: "/stats", icon: "bar_chart", key: "nav.stats" },
  { href: "/legs/pending", icon: "move_to_inbox", key: "nav.pending" },
]

function isTabActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname.startsWith(href)
}

function TabLink({ href, icon, label, active, badge = 0 }: { href: string; icon: string; label: string; active: boolean; badge?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={[
        "relative flex min-h-[52px] min-w-0 flex-auto flex-col items-center justify-center gap-0.5 transition-colors",
        active ? "text-primary" : "text-on-surface-variant hover:text-primary",
      ].join(" ")}
    >
      <span className="relative">
        <span
          aria-hidden="true"
          className="material-symbols-outlined block text-2xl leading-none"
          style={active ? { fontVariationSettings: "'FILL' 1" } : undefined}
        >
          {icon}
        </span>
        {badge > 0 && (
          <span className="absolute -right-2.5 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-tertiary px-1 text-xs font-bold leading-none text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </span>
      <span className="text-[13px] font-semibold leading-tight tracking-tight">{label}</span>
    </Link>
  )
}

// ─── BottomNav ─────────────────────────────────────────────────────────────

export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, status } = useSession()
  const [scanOpen, setScanOpen] = useState(false)
  const t = useT()
  const { data: activeTrip } = useActiveTrip()
  const { data: pendingLegs } = usePendingLegs()
  const isGuest = useIsGuest()

  // Guard — per BEST_PRACTICES.md: sin guard → bucle en móvil
  if (status === "loading") return null
  if (!session) return null

  return (
    <>
      {/* ── Barra inferior — solo móvil ─────────────────────── */}
      <nav
        className="fixed bottom-0 left-0 w-full md:hidden z-50
                   bg-surface/95 backdrop-blur-xl
                   shadow-[0_-8px_32px_rgba(26,28,30,0.06)]
                   border-t border-outline-variant/20"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 12px)" }}
        aria-label={t("nav.main")}
      >
        {/* 64 px de alto: los pies fijos de los formularios se apoyan en bottom-[64px] */}
        <div className="flex h-16 items-center gap-1 px-1.5">
          {LEFT_TABS.map(({ href, icon, key }) => (
            <TabLink key={href} href={href} icon={icon} label={t(key)} active={isTabActive(href, pathname)} />
          ))}

          {/* Tab central: Escanear. Un invitado es de solo lectura */}
          {!isGuest && (
            <button
              type="button"
              onClick={() => setScanOpen(true)}
              className="flex min-h-[54px] flex-auto flex-col items-center justify-center gap-0.5 rounded-full bg-primary px-2 text-on-primary transition-colors active:bg-primary-container"
            >
              <span className="material-symbols-outlined block text-2xl leading-none" aria-hidden="true">
                document_scanner
              </span>
              <span className="text-[13px] font-semibold leading-tight tracking-tight">{t("nav.scan")}</span>
            </button>
          )}

          {RIGHT_TABS.map(({ href, icon, key }) => (
            <TabLink
              key={href}
              href={href}
              icon={icon}
              label={t(key)}
              active={isTabActive(href, pathname)}
              badge={href === "/legs/pending" ? pendingLegs?.length : 0}
            />
          ))}
        </div>
      </nav>

      {/* ── Scan Sheet ──────────────────────────────────────── */}
      {scanOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black/40 z-[60] md:hidden"
            onClick={() => setScanOpen(false)}
            aria-hidden="true"
          />

          {/* Sheet */}
          <div
            className="fixed bottom-0 left-0 w-full z-[70] md:hidden
                       bg-surface rounded-t-[16px]
                       shadow-[0_-8px_32px_rgba(26,28,30,0.12)]
                       px-6 pt-4"
            style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
            role="dialog"
            aria-modal="true"
            aria-label="Añadir gasto"
          >
            {/* Handle */}
            <div className="w-10 h-1 bg-outline-variant rounded-full mx-auto mb-5" />

            <p className="font-headline font-bold text-base text-on-surface mb-4">
              {t("scan.title")}
            </p>

            {/* Escanear recibo — Flujo B (OCR) */}
            <button
              type="button"
              onClick={() => {
                setScanOpen(false)
                router.push("/expenses/scan")
              }}
              className="w-full flex items-center gap-4 p-4 rounded-xl
                         bg-primary text-on-primary min-h-[56px]
                         transition-opacity active:opacity-80"
            >
              <span
                className="material-symbols-outlined text-xl flex-shrink-0"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                add_a_photo
              </span>
              <div className="text-left">
                <p className="font-bold text-sm">{t("scan.receipt")}</p>
                <p className="text-xs opacity-80">{t("scan.receipt_sub")}</p>
              </div>
            </button>

            {/* Entrada manual — Flujo A */}
            <button
              type="button"
              onClick={() => {
                setScanOpen(false)
                // Con un viaje activo se abre directamente el formulario de ese viaje
                router.push(activeTrip ? `/trips/${activeTrip.id}?add=1` : "/trips")
              }}
              className="w-full flex items-center gap-4 p-4 rounded-xl
                         bg-surface-container-low text-on-surface min-h-[56px] mt-3
                         transition-opacity active:opacity-80"
            >
              <span className="material-symbols-outlined text-xl text-primary flex-shrink-0">
                edit_note
              </span>
              <div className="text-left">
                <p className="font-bold text-sm">{t("scan.manual")}</p>
                <p className="text-xs text-on-surface-variant">{t("scan.manual_sub")}</p>
              </div>
            </button>
          </div>
        </>
      )}
    </>
  )
}
