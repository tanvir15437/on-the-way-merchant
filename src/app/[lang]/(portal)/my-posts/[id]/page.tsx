import { Suspense } from "react"
import type { Metadata } from "next"
import { PageNote } from "@/components/portal/bits"
import { PostDetail } from "@/components/portal/post-detail"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.myPosts.title }
}

/** One of the member's posts with its offers. The id is read in the browser. DEMO data. */
export default async function PostPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  return (
    <Suspense fallback={<PageNote>{t.portal.post.loading}</PageNote>}>
      <PostDetail
        t={t.portal}
        services={t.nav.serviceItems}
        locale={locale}
        links={{ myPosts: href(locale, "myPosts"), bookings: href(locale, "bookings"), messages: href(locale, "messages"), newPost: href(locale, "newPost") }}
      />
    </Suspense>
  )
}
