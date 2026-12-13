"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { CalendarDays, CircleCheck, Clock, Eye, Info, MapPin, Pencil, PencilLine, Radio, Share2, Star, Trash2, UserCheck, X, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { AvatarPhoto, type DummyPerson } from "@/components/shared/avatar-photo"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { navIcons } from "@/components/site/nav-icons"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { newId, update, useDemo, useDemoReady, withEvent, type PostStatus } from "@/lib/demo-store"
import { chooseOffer, declineOffer, deletePost, patchPost, posterRole, postsView, type OfferView, type PostView } from "@/lib/market"
import { formatNumber, formatTaka, previewBreakdown } from "@/lib/money"
import { cn } from "@/lib/utils"
import { BackLink, btn, DemoControls, fill, PageNote } from "./bits"

type P = Dictionary["portal"]
type Links = { myPosts: string; bookings: string; messages: string; newPost: string }

export const postStatusLook: Record<PostStatus, { tone: Tone; icon: LucideIcon }> = {
  live: { tone: "primary", icon: Radio },
  picked: { tone: "info", icon: UserCheck },
  draft: { tone: "neutral", icon: PencilLine },
  done: { tone: "success", icon: CircleCheck },
  expired: { tone: "neutral", icon: Clock },
  closed: { tone: "neutral", icon: X },
}

/** Label for a post status; "closed" shares the Closed tab's word. */
export const postStatusLabel = (t: P["myPosts"], status: PostStatus) => (status === "closed" ? t.tabs.closed : t.status[status])

/**
 * One of the member's own posts, from the poster's side: what was posted, its state, and every offer.
 * Choose one → a booking starts and the rest are declined; decline one at a time; close, edit, publish.
 */
export function PostDetail({ t, services, locale, links }: { t: P; services: Dictionary["nav"]["serviceItems"]; locale: Locale; links: Links }) {
  const params = useParams<{ id: string }>()
  const id = decodeURIComponent(params.id)
  const s = useDemo()
  const ready = useDemoReady()
  const post = useMemo(() => postsView(t.myPosts.posts, s, t.postForm.units, locale).find((p) => p.id === id), [t, s, locale, id])

  if (!post)
    return (
      <div className="grid gap-6">
        <BackLink href={links.myPosts}>{t.post.back}</BackLink>
        <PageNote action={ready ? <Link href={links.myPosts} className={btn.solid}>{t.post.back}</Link> : undefined}>{ready ? t.post.notFound : t.post.loading}</PageNote>
      </div>
    )
  return <Post key={post.id} post={post} t={t} services={services} locale={locale} links={links} />
}

function Post({ post, t, services, locale, links }: { post: PostView; t: P; services: Dictionary["nav"]["serviceItems"]; locale: Locale; links: Links }) {
  const router = useRouter()
  const pt = t.post
  const look = postStatusLook[post.status]
  const Icon = navIcons[post.service]
  const [confirming, setConfirming] = useState<OfferView | null>(null)
  const offersOpen = post.status === "live"

  const note: Record<PostStatus, string> = {
    live: pt.liveText,
    picked: fill(pt.pickedText, { name: post.picked ?? "" }),
    draft: pt.draftText,
    done: fill(pt.doneText, { name: post.picked ?? "" }),
    expired: pt.expiredText,
    closed: pt.closedText,
  }

  function demoOffer() {
    const samples = pt.sampleOffers
    const sample = samples[(post.offers.length + post.title.length) % samples.length]
    // a believable price near the member's: −10% … +10%, rounded to 10 tk
    const price = Math.max(50, Math.round((post.price * (0.9 + Math.random() * 0.2)) / 10) * 10)
    update((s) =>
      withEvent(
        { ...s, extraOffers: { ...s.extraOffers, [post.id]: [{ ...sample, who: sample.who as DummyPerson, id: newId("x"), price, at: Date.now() }, ...(s.extraOffers[post.id] ?? [])] } },
        { kind: "offerIn", name: sample.name, title: post.title, to: "myPosts", ref: post.id },
      ),
    )
    toast(fill(pt.toast.newOffer, { name: sample.name }))
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <BackLink href={links.myPosts}>{pt.back}</BackLink>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-14 font-medium text-body">
            <span className="grid size-8 place-items-center rounded-full bg-paper text-ink">
              <Icon aria-hidden className="size-4" />
            </span>
            {services[post.service].title}
          </p>
          <h1 className="mt-3 font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{post.title}</h1>
        </div>
        <StatusBadge tone={look.tone} icon={look.icon} label={postStatusLabel(t.myPosts, post.status)} />
      </header>

      {/* actions for the post itself */}
      <div className="flex flex-wrap gap-2">
        {post.status === "draft" && (
          <button
            type="button"
            className={btn.solid}
            onClick={() => {
              patchPost(post, { status: "live" }, "posted")
              toast.success(pt.toast.published)
            }}
          >
            {pt.actions.publish}
          </button>
        )}
        {post.bookingId && (
          <Link href={`${links.bookings}/${post.bookingId}`} className={btn.solid}>
            {pt.actions.booking}
          </Link>
        )}
        {(post.status === "live" || post.status === "draft") && (
          <Link href={`${links.newPost}?edit=${encodeURIComponent(post.id)}`} className={btn.outline}>
            <Pencil aria-hidden className="size-4" /> {pt.actions.edit}
          </Link>
        )}
        {post.status === "live" && (
          <button
            type="button"
            className={btn.outline}
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => {})
              toast(pt.toast.copied)
            }}
          >
            <Share2 aria-hidden className="size-4" /> {pt.actions.share}
          </button>
        )}
        {post.status === "live" && (
          <button
            type="button"
            className={btn.danger}
            onClick={() => {
              patchPost(post, { status: "closed" }, "closed")
              toast(pt.toast.closed)
            }}
          >
            <X aria-hidden className="size-4" /> {pt.actions.close}
          </button>
        )}
        {post.status === "draft" && (
          <button
            type="button"
            className={btn.danger}
            onClick={() => {
              deletePost(post)
              toast(pt.toast.deleted)
              router.push(links.myPosts)
            }}
          >
            <Trash2 aria-hidden className="size-4" /> {pt.actions.delete}
          </button>
        )}
        {["done", "expired", "closed"].includes(post.status) && (
          <Link href={`${links.newPost}?again=${encodeURIComponent(post.id)}`} className={btn.outline}>
            {pt.actions.again}
          </Link>
        )}
      </div>

      <p className="flex items-start gap-2 rounded-card bg-paper px-4 py-3 text-16 text-ink">
        <Info aria-hidden className="mt-1 size-4 shrink-0 text-body" /> {note[post.status]}
      </p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <section className="grid content-start gap-5 rounded-tile border border-line p-5 sm:p-6">
          <p className="font-display text-40 leading-none font-semibold text-ink tabular-nums">
            {formatTaka(post.price * 100, locale)}
            {post.unit && <span className="ml-1 font-sans text-16 font-normal text-body">/ {post.unit}</span>}
          </p>
          <dl className="grid gap-3 text-16">
            {(
              [
                [MapPin, pt.facts.where, post.where],
                [CalendarDays, pt.facts.when, post.when],
                [Eye, pt.facts.views, formatNumber(post.views, locale)],
                [Clock, pt.facts.posted, post.posted],
              ] as const
            ).map(([I, k, v]) => (
              <div key={k} className="flex items-center gap-3">
                <I aria-hidden className="size-4 shrink-0 text-body" />
                <dt className="sr-only">{k}</dt>
                <dd className="text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <div>
            <h2 className="text-14 font-medium text-body">{pt.details}</h2>
            <p className="mt-1 text-16 whitespace-pre-line text-ink">{post.details || pt.noDetails}</p>
          </div>
        </section>

        <section aria-labelledby="offers-title" className="grid content-start gap-4 rounded-tile border border-line p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="offers-title" className="font-sans text-20 font-semibold text-ink">
                {pt.offersTitle} <span className="text-body tabular-nums">{formatNumber(post.offers.length, locale)}</span>
              </h2>
              <p className="mt-0.5 text-14 text-body">{pt.offersCaption}</p>
            </div>
          </div>

          {post.offers.length === 0 ? (
            <p className="rounded-card bg-paper px-4 py-8 text-center text-16 text-body">{pt.none}</p>
          ) : (
            <ul className="grid gap-3">
              {post.offers.map((o) => (
                <li key={o.id} className={cn("grid gap-3 rounded-card border p-4", o.state === "chosen" ? "border-ink" : "border-line", o.state === "declined" && "opacity-60")}>
                  <div className="flex items-center gap-3">
                    <AvatarPhoto who={o.who} size={44} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-16 font-semibold text-ink">{o.name}</p>
                      <p className="flex items-center gap-1.5 text-14 text-body">
                        <Star aria-hidden className="size-3.5 fill-warning text-warning" />
                        <span className="font-medium text-ink">{formatNumber(o.rating, locale)}</span> · {t.myPosts.sheet.jobs.replace("{n}", formatNumber(o.jobs, locale))}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-12 text-body">{t.myPosts.sheet.asks}</p>
                      <p className="font-display text-24 leading-none font-semibold whitespace-nowrap text-ink tabular-nums">{formatTaka(o.price * 100, locale)}</p>
                    </div>
                  </div>
                  <p className="rounded-card bg-paper px-3 py-2.5 text-14 text-ink">{o.note}</p>

                  {confirming?.id === o.id ? (
                    <div className="grid gap-3 rounded-card bg-paper p-4">
                      <p className="font-sans text-16 font-semibold text-ink">{fill(pt.choose.title, { name: o.name })}</p>
                      <p className="text-14 text-body">
                        {posterRole(post.service) === "requested"
                          ? fill(pt.choose.pay, { name: o.name, amount: formatTaka(previewBreakdown(o.price * 100).clientPays, locale) })
                          : fill(pt.choose.get, { name: o.name, amount: formatTaka(previewBreakdown(o.price * 100).workerGets, locale) })}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={cn(btn.solid, btn.small)}
                          onClick={() => {
                            const bookingId = chooseOffer(post, o)
                            toast.success(fill(pt.toast.chosen, { name: o.name }))
                            router.push(`${links.bookings}/${bookingId}`)
                          }}
                        >
                          {fill(pt.choose.confirm, { name: o.name })}
                        </button>
                        <button type="button" className={cn(btn.outline, btn.small)} onClick={() => setConfirming(null)}>
                          {pt.choose.back}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {o.state === "waiting" && offersOpen ? (
                        <>
                          <button type="button" className={cn(btn.solid, btn.small)} onClick={() => setConfirming(o)}>
                            {pt.actions.choose}
                          </button>
                          <Link href={links.messages} className={cn(btn.outline, btn.small)}>
                            {pt.actions.message}
                          </Link>
                          <button
                            type="button"
                            className={cn(btn.outline, btn.small, "ml-auto")}
                            onClick={() => {
                              declineOffer(post, o)
                              toast(fill(pt.toast.declined, { name: o.name }))
                            }}
                          >
                            {pt.actions.decline}
                          </button>
                        </>
                      ) : (
                        <span className="text-14 font-medium text-body">{pt.offerState[o.state]}</span>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <DemoControls t={t.demoControls}>
        {post.status === "live" && (
          <button type="button" className={cn(btn.outline, btn.small)} onClick={demoOffer}>
            {pt.demoOffer}
          </button>
        )}
      </DemoControls>
    </div>
  )
}
