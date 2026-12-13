"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { CalendarDays, CircleCheck, Eye, Inbox, MapPin, Radio, Search } from "lucide-react"
import { AvatarPhoto } from "@/components/shared/avatar-photo"
import { StatusBadge } from "@/components/shared/status-badge"
import { navIcons } from "@/components/site/nav-icons"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { useDemo, type PostStatus } from "@/lib/demo-store"
import { postsView } from "@/lib/market"
import { formatNumber, formatTaka } from "@/lib/money"
import { cn } from "@/lib/utils"
import { postStatusLabel, postStatusLook } from "./post-detail"
import { StatStrip } from "./stat-strip"

type Tab = "live" | "draft" | "closed"
const tabOf: Record<PostStatus, Tab> = { live: "live", picked: "live", draft: "draft", done: "closed", expired: "closed", closed: "closed" }

/**
 * The member's own posts as cards, split into Live / Drafts / Closed, with search and counts.
 * A card opens the post page (offers, choose someone, close, edit). Sample posts plus this browser's changes.
 */
export function MyPostsView({
  t,
  services,
  links,
  locale,
}: {
  t: Dictionary["portal"]
  services: Dictionary["nav"]["serviceItems"]
  links: { myPosts: string; newPost: string }
  locale: Locale
}) {
  const p = t.myPosts
  const s = useDemo()
  const posts = useMemo(() => postsView(p.posts, s, t.postForm.units, locale), [p.posts, s, t.postForm.units, locale])
  const [tab, setTab] = useState<Tab>("live")
  const [query, setQuery] = useState("")

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { live: 0, draft: 0, closed: 0 }
    posts.forEach((x) => c[tabOf[x.status]]++)
    return c
  }, [posts])
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return posts.filter((x) => tabOf[x.status] === tab && (!q || [x.title, x.where].some((v) => v.toLowerCase().includes(q))))
  }, [posts, tab, query])

  const live = posts.filter((x) => x.status === "live" || x.status === "picked")
  const waiting = (x: (typeof posts)[number]) => x.offers.filter((o) => o.state === "waiting").length

  return (
    <div className="grid min-w-0 gap-6 lg:gap-8">
      <StatStrip
        className="sm:grid-cols-2"
        stats={[
          { label: p.stats.live, value: formatNumber(live.length, locale), icon: Radio },
          { label: p.stats.offers, value: formatNumber(posts.filter((x) => x.status === "live").reduce((n, x) => n + waiting(x), 0), locale), icon: Inbox },
          { label: p.stats.views, value: formatNumber(live.reduce((n, x) => n + x.views, 0), locale), icon: Eye },
          { label: p.stats.done, value: formatNumber(posts.filter((x) => x.status === "done").length, locale), icon: CircleCheck },
        ]}
      />

      <div className="grid min-w-0 gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label={p.title} className="inline-flex w-fit gap-1 rounded-full bg-paper p-1">
            {(["live", "draft", "closed"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(key)}
                className={cn(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-14 font-medium whitespace-nowrap transition-colors",
                  tab === key ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-body hover:text-ink",
                )}
              >
                {p.tabs[key]}
                <span className="text-body tabular-nums">{formatNumber(counts[key], locale)}</span>
              </button>
            ))}
          </div>
          <label className="relative block sm:w-72">
            <span className="sr-only">{p.search}</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-body" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={p.search}
              className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-10 text-14 text-ink outline-none placeholder:text-body/70 focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10"
            />
          </label>
        </div>

        {shown.length === 0 ? (
          <div className="grid place-items-center gap-4 rounded-tile bg-paper px-6 py-16 text-center">
            <p className="text-16 text-body">{p.empty[tab]}</p>
            <Link href={links.newPost} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-16 font-medium text-white">
              {p.newPost}
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {shown.map((x) => {
              const look = postStatusLook[x.status]
              const Icon = navIcons[x.service]
              const open = waiting(x)
              return (
                <li key={x.id} className="relative flex min-w-0 flex-col gap-4 rounded-tile border border-line p-5 transition-colors hover:border-ink/30">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex min-w-0 items-center gap-2 text-14 font-medium text-body">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink">
                        <Icon aria-hidden className="size-4" />
                      </span>
                      <span className="truncate">{services[x.service].title}</span>
                    </span>
                    <StatusBadge tone={look.tone} icon={look.icon} label={postStatusLabel(p, x.status)} className="shrink-0" />
                  </div>

                  <div>
                    <h3 className="font-sans text-18 leading-snug font-semibold text-ink">
                      {/* the whole card is the link (stretched), so keyboard users get one stop per card */}
                      <Link href={`${links.myPosts}/${x.id}`} className="after:absolute after:inset-0 after:rounded-tile focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ink/20">
                        {x.title}
                      </Link>
                    </h3>
                    <p className="mt-2 flex items-center gap-2 text-14 text-ink">
                      <MapPin aria-hidden className="size-4 shrink-0 text-body" /> {x.where}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-14 text-ink">
                      <CalendarDays aria-hidden className="size-4 shrink-0 text-body" /> {x.when}
                    </p>
                  </div>

                  <p className="font-display text-32 leading-none font-semibold text-ink tabular-nums">
                    {formatTaka(x.price * 100, locale)}
                    {x.unit && <span className="ml-1 font-sans text-14 font-normal text-body">/ {x.unit}</span>}
                  </p>

                  <div className="mt-auto flex min-h-11 items-center gap-3 rounded-card bg-paper px-3 py-2">
                    {x.picked && (x.status === "picked" || x.status === "done") ? (
                      <>
                        <AvatarPhoto who={x.offers.find((o) => o.state === "chosen")?.who ?? "man1"} size={32} />
                        <span className="text-14 font-medium text-ink">{(x.status === "done" ? p.doneBy : p.pickedBy).replace("{name}", x.picked)}</span>
                      </>
                    ) : open > 0 && x.status === "live" ? (
                      <>
                        <span className="flex -space-x-2">
                          {x.offers
                            .filter((o) => o.state === "waiting")
                            .slice(0, 3)
                            .map((o) => (
                              <AvatarPhoto key={o.id} who={o.who} size={32} className="ring-2 ring-paper" />
                            ))}
                        </span>
                        <span className="text-14 font-semibold text-ink">{open === 1 ? p.oneOffer : p.offers.replace("{n}", formatNumber(open, locale))}</span>
                      </>
                    ) : (
                      <span className="text-14 text-body">{p.noOffers}</span>
                    )}
                  </div>

                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-14 text-body">
                    {x.views > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <Eye aria-hidden className="size-4" /> {p.views.replace("{n}", formatNumber(x.views, locale))}
                      </span>
                    )}
                    <span>{x.posted}</span>
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
