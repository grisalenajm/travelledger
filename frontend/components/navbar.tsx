"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut, useSession } from "next-auth/react"

import { useNotificationCount } from "@/hooks/use-notifications"
import { usePendingLegs } from "@/hooks/use-trip-legs"
import { useIsGuest } from "@/hooks/use-is-guest"
import { useT } from "@/lib/i18n"
import { LanguageSelector } from "@/components/language-selector"

const NAV_LINKS = [
  { href: "/", icon: "home", key: "nav.home" },
  { href: "/trips", icon: "luggage", key: "nav.trips" },
  { href: "/stats", icon: "bar_chart", key: "nav.stats" },
  { href: "/legs/pending", icon: "move_to_inbox", key: "nav.pending" },
]

function isActive(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

/** Título de la página para la TopBar móvil, derivado del pathname */
function getMobileTitle(pathname: string, t: (key: string) => string): string {
  if (pathname === "/") return "Ledger"
  if (pathname === "/trips") return t("trips.title")
  if (pathname === "/trips/new") return t("nav.new_trip")
  if (pathname.includes("/itinerary")) return t("nav.itinerary")
  if (pathname.includes("/map")) return t("nav.map")
  if (pathname.includes("/stats") && pathname !== "/stats") return t("nav.stats")
  if (pathname.startsWith("/trips/") && pathname.includes("/expenses/")) return t("nav.expense")
  if (pathname.startsWith("/trips/") && pathname.includes("/edit")) return t("nav.edit_trip")
  if (pathname.startsWith("/trips/")) return t("nav.trip")
  if (pathname === "/stats") return t("nav.stats")
  if (pathname.startsWith("/settings/profile")) return t("settings.profile")
  if (pathname.startsWith("/settings/payment-methods")) return t("nav.payment_methods")
  if (pathname.startsWith("/settings/cards")) return t("nav.cards")
  if (pathname.startsWith("/settings/users")) return t("settings.users")
  if (pathname.startsWith("/settings")) return t("settings.title")
  if (pathname === "/notifications") return t("nav.notifications")
  if (pathname.startsWith("/legs/pending")) return t("nav.pending")
  if (pathname.startsWith("/expenses/scan")) return t("nav.scan")
  return "Ledger"
}

export function Navbar() {
  const { data: session, status } = useSession()
  const pathname = usePathname()
  const { data: notifCount } = useNotificationCount()
  const isGuest = useIsGuest()
  const t = useT()
  const unread = notifCount?.unread ?? 0
  const { data: pendingLegs } = usePendingLegs()
  const pending = pendingLegs?.length ?? 0

  // Guard per BEST_PRACTICES.md — sin esto → bucle de re-renders en móvil
  if (status === "loading") return null
  if (!session) return null

  const initial = session.user?.name?.[0]?.toUpperCase() ?? "?"

  const handleLogout = async () => {
    try {
      await fetch("/api/proxy/auth/logout", { method: "POST" })
    } catch {
      // ignore — proceed with signOut regardless
    }
    signOut({ callbackUrl: "/login" })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-[clamp(16px,4vw,56px)] h-14 md:h-[72px] flex items-center gap-2 lg:gap-6">

        {/* Logo — solo desktop */}
        <Link
          href="/"
          className="hidden lg:block font-headline font-extrabold text-2xl text-primary tracking-tight"
        >
          Ledger
        </Link>

        {/* Título dinámico — solo móvil */}
        <span className="md:hidden flex-1 min-w-0 truncate font-headline font-extrabold text-xl text-primary tracking-tight">
          {getMobileTitle(pathname, t)}
        </span>

        {/* Desktop nav: icono y texto (el icono desde 1280 px y el logo desde 1024: antes no caben) */}
        <nav aria-label={t("nav.main")} className="hidden md:flex flex-1 items-center gap-1">
          {NAV_LINKS.map(({ href, icon, key }) => {
            const active = isActive(href, pathname)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={[
                  "inline-flex min-h-[44px] items-center gap-2 rounded-xl px-2 lg:px-3.5 text-[15px] font-semibold transition-colors",
                  active
                    ? "bg-secondary-container text-primary"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
                ].join(" ")}
              >
                {/* Envoltorio: la hoja de Google fija display en .material-symbols-outlined y pisa `hidden` */}
                <span className="hidden xl:block" aria-hidden="true">
                  <span className="material-symbols-outlined block text-xl leading-none">{icon}</span>
                </span>
                {t(key)}
                {href === "/legs/pending" && pending > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-tertiary px-1.5 text-xs font-bold tabular-nums text-white">
                    {pending > 9 ? "9+" : pending}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Desktop right side */}
        <div className="hidden md:flex items-center lg:gap-2">
          {!isGuest && (
            <Link
              href="/expenses/scan"
              aria-label={t("nav.scan_ticket")}
              className="mr-1 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-3.5 lg:px-[18px] text-[15px] font-semibold text-on-primary
                         transition-colors hover:bg-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span className="material-symbols-outlined text-xl leading-none" aria-hidden="true">document_scanner</span>
              <span className="hidden lg:inline">{t("nav.scan_ticket")}</span>
            </Link>
          )}
          <Link
            href="/notifications"
            className={[
              "relative grid h-11 w-11 place-items-center rounded-lg transition-colors",
              pathname.startsWith("/notifications")
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
            ].join(" ")}
            title={t("nav.notifications")}
          >
            <span className="material-symbols-outlined text-xl">notifications</span>
            {unread > 0 && (
              <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
          <LanguageSelector />
          {!isGuest && (
            <Link
              href="/settings"
              className={[
                "h-11 w-11 rounded-full bg-tertiary-fixed text-tertiary font-headline font-bold text-base flex items-center justify-center transition-colors hover:bg-tertiary-fixed/70",
                pathname.startsWith("/settings") ? "ring-2 ring-primary ring-offset-1" : "",
              ].join(" ")}
              title={session.user?.name ?? t("settings.profile")}
            >
              {initial}
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="grid h-11 w-11 place-items-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
            title={t("nav.logout")}
          >
            <span className="material-symbols-outlined text-xl">logout</span>
          </button>
        </div>

        {/* Mobile right side: notifications badge + avatar */}
        <div className="flex md:hidden items-center gap-1">
          <LanguageSelector />
          <Link
            href="/notifications"
            className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            title={t("nav.notifications")}
          >
            <span className="material-symbols-outlined text-xl">notifications</span>
            {unread > 0 && (
              <span className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-error text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </Link>
          {!isGuest && (
            <Link
              href="/settings"
              className={[
                "h-11 w-11 rounded-full bg-tertiary-fixed text-tertiary font-headline font-bold text-base flex items-center justify-center transition-colors hover:bg-tertiary-fixed/70",
                pathname.startsWith("/settings") ? "ring-2 ring-primary ring-offset-1" : "",
              ].join(" ")}
              title={session.user?.name ?? t("settings.profile")}
            >
              {initial}
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            title={t("nav.logout")}
          >
            <span className="material-symbols-outlined text-xl">logout</span>
          </button>
        </div>
      </div>
    </header>
  )
}
