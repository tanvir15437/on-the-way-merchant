import { Suspense } from "react"
import type { Metadata } from "next"
import { PageNote } from "@/components/portal/bits"
import { PostForm } from "@/components/portal/post-form"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getDictionary()).portal.postForm.newTitle }
}

/** New post, edit or post again (the form reads ?edit / ?again / ?from=web in the browser). DEMO. */
export default async function NewPostPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  return (
    <Suspense fallback={<PageNote>{t.portal.post.loading}</PageNote>}>
      <PostForm t={t.portal} locale={locale} links={{ myPosts: href(locale, "myPosts") }} />
    </Suspense>
  )
}
