import { Suspense } from "react"
import type { Metadata } from "next"
import { BookingDetail } from "@/components/portal/booking-detail"
import { PageNote } from "@/components/portal/bits"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.booking.title }
}

/**
 * One booking. The id is read in the browser (sample ids and ones made in this browser both work),
 * so the page shell is static and the booking fills in under Suspense. DEMO data.
 */
export default async function BookingPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  return (
    <Suspense fallback={<PageNote>{t.portal.booking.loading}</PageNote>}>
      <BookingDetail
        t={t.portal}
        statusLabels={t.status.task}
        services={t.nav.serviceItems}
        locale={locale}
        links={{
          bookings: href(locale, "bookings"),
          messages: href(locale, "messages"),
          wallet: href(locale, "wallet"),
          forYou: href(locale, "forYou"),
          myPosts: href(locale, "myPosts"),
        }}
      />
    </Suspense>
  )
}
