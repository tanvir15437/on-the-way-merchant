import type { Metadata } from "next"
import { Info } from "lucide-react"
import { BookingsOverview } from "@/components/portal/bookings-table"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.portal.bookings.title }
}

/** Bookings: counts strip, then the filterable list (structure from the team dashboard's leads page). Each row opens the booking. DEMO rows. */
export default async function BookingsPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const b = t.portal.bookings

  return (
    <div className="grid grid-cols-1 gap-6 lg:gap-8">
      <div>
        <h1 className="font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{b.title}</h1>
        <p className="mt-2 text-16 text-body">{b.subtitle}</p>
        <p className="mt-1 flex items-center gap-2 text-14 text-body">
          <Info aria-hidden className="size-4 shrink-0" /> {t.portal.demo}
        </p>
      </div>

      <BookingsOverview t={b} services={t.nav.serviceItems} statusLabels={t.status.task} locale={locale} bookingsHref={href(locale, "bookings")} />
    </div>
  )
}
