import type { Metadata } from "next"
import { Info } from "lucide-react"
import { MyPostsView } from "@/components/portal/my-posts-view"
import { PillLink } from "@/components/site/kit"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.myPosts.title }
}

/** The member's own posts: counts, then cards by Live / Drafts / Closed. Each card opens the post with its offers. DEMO posts. */
export default async function MyPostsPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const p = t.portal.myPosts

  return (
    <div className="grid grid-cols-1 gap-6 lg:gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{p.title}</h1>
          <p className="mt-2 max-w-2xl text-16 text-body">{p.subtitle}</p>
          <p className="mt-1 flex items-center gap-2 text-14 text-body">
            <Info aria-hidden className="size-4 shrink-0" /> {t.portal.demo}
          </p>
        </div>
        <PillLink href={href(locale, "newPost")}>{p.newPost}</PillLink>
      </div>

      <MyPostsView t={t.portal} services={t.nav.serviceItems} links={{ myPosts: href(locale, "myPosts"), newPost: href(locale, "newPost") }} locale={locale} />
    </div>
  )
}
