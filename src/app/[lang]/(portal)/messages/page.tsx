import type { Metadata } from "next"
import { MessagesView } from "@/components/portal/messages-view"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.messages.title }
}

/** Inbox: conversation list + open chat, filling the page. DEMO conversations from the dictionary. */
export default async function MessagesPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const m = t.portal.messages

  return (
    <>
      {/* no page header: the inbox fills the page like a chat app; the title stays for screen readers and the tab */}
      <h1 className="sr-only">{m.title}</h1>
      <MessagesView t={m} services={t.nav.serviceItems} statusLabels={t.status.task} bookingsHref={href(locale, "bookings")} locale={locale} />
    </>
  )
}
