import type { Metadata } from "next"
import { Info } from "lucide-react"
import { NotificationsView } from "@/components/portal/activity"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.notifications.title }
}

/** Offers, payments and booking steps in one list. DEMO data plus this browser's activity. */
export default async function NotificationsPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const n = t.portal.notifications
  return (
    <div className="grid max-w-4xl grid-cols-1 gap-6 lg:gap-8">
      <div>
        <h1 className="font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{n.title}</h1>
        <p className="mt-2 text-16 text-body">{n.subtitle}</p>
        <p className="mt-1 flex items-center gap-2 text-14 text-body">
          <Info aria-hidden className="size-4 shrink-0" /> {t.portal.demo}
        </p>
      </div>
      <NotificationsView
        t={t.portal}
        locale={locale}
        links={{ bookings: href(locale, "bookings"), myPosts: href(locale, "myPosts"), myOffers: href(locale, "myOffers"), wallet: href(locale, "wallet"), dashboard: href(locale, "dashboard") }}
      />
    </div>
  )
}
