import { Suspense } from "react"
import type { Metadata } from "next"
import { PortalShell, type PortalNav } from "@/components/portal/portal-shell"
import { LanguageSwitch } from "@/components/shared/language-switch"
import { href, type RouteKey } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

// Account pages are private: keep them out of search results.
export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * Shell for the logged-in portal (dashboard, bookings …). DEMO: there is no session yet,
 * so the pages open for anyone and show sample data for one member.
 */
export default async function PortalLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale()
  const t = await getDictionary()
  const p = t.portal
  const l = (key: RouteKey) => href(locale, key)
  const items = (keys: (keyof typeof p.nav.items & RouteKey)[]) => keys.map((key) => ({ key, label: p.nav.items[key], href: l(key) }))

  const nav: PortalNav = {
    label: p.nav.label,
    search: { label: p.nav.search, action: l("find") },
    newPost: { label: p.nav.newPost, href: l("newPost") },
    groups: [
      { label: p.nav.groups.main, items: items(["dashboard", "forYou", "messages", "bookings", "myPosts", "myOffers"]) },
      { label: p.nav.groups.money, items: items(["wallet", "earnings"]) },
      { label: p.nav.groups.account, items: items(["verification", "profile", "preferences", "settings"]) },
    ],
    backToSite: { label: p.nav.backToSite, href: l("home") },
    logout: { label: p.nav.logout, href: l("home") },
    toggle: p.nav.toggle,
    notifications: { label: p.nav.notifications, href: l("notifications"), seededUnread: p.notifications.items.filter((n) => n.unread).map((n) => n.id) },
    profile: { label: p.nav.profile, href: l("profile") },
    user: p.user,
    greeting: p.greeting,
    brandHref: l("dashboard"),
  }

  return (
    <PortalShell
      nav={nav}
      languageSwitch={
        // reads the URL: on dynamic pages that is only known at request time
        <Suspense fallback={null}>
          <LanguageSwitch current={locale} label={t.common.switchLanguage} className="rounded-full px-3.5 text-16 font-medium" />
        </Suspense>
      }
    >
      <main id="main">{children}</main>
    </PortalShell>
  )
}
