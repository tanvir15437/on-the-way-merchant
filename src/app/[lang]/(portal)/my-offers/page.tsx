import type { Metadata } from "next"
import { Info } from "lucide-react"
import { MyOffersView } from "@/components/portal/my-offers-view"
import { PillLink } from "@/components/site/kit"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.myOffers.title }
}

/** Offers the member sent on other people's posts, by Waiting / Accepted / Closed. DEMO data. */
export default async function MyOffersPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const o = t.portal.myOffers
  return (
    <div className="grid grid-cols-1 gap-6 lg:gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{o.title}</h1>
          <p className="mt-2 max-w-2xl text-16 text-body">{o.subtitle}</p>
          <p className="mt-1 flex items-center gap-2 text-14 text-body">
            <Info aria-hidden className="size-4 shrink-0" /> {t.portal.demo}
          </p>
        </div>
        <PillLink href={href(locale, "forYou")}>{o.actions.find}</PillLink>
      </div>
      <MyOffersView
        t={t.portal}
        services={t.nav.serviceItems}
        locale={locale}
        links={{ bookings: href(locale, "bookings"), messages: href(locale, "messages"), forYou: href(locale, "forYou") }}
      />
    </div>
  )
}
