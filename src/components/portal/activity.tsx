"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  Ban,
  BellRing,
  CircleCheck,
  CreditCard,
  FileText,
  Hammer,
  HandCoins,
  Hourglass,
  Inbox,
  KeyRound,
  Scale,
  Star,
  UserCheck,
  type LucideIcon,
} from "lucide-react"
import { AvatarPhoto } from "@/components/shared/avatar-photo"
import type { RouteKey } from "@/config/routes"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { useDemo } from "@/lib/demo-store"
import { bookingsView, markRead, noticesView, postsView, todosView, type NoticeView } from "@/lib/market"
import { formatNumber } from "@/lib/money"
import { cn } from "@/lib/utils"
import { btn, fill } from "./bits"

type P = Dictionary["portal"]
/** Base address for each list a notice or to-do can open; an id is added after it. */
export type ListLinks = Partial<Record<RouteKey, string>>

const kindIcon: Record<string, LucideIcon> = {
  posted: FileText,
  draft: FileText,
  offerIn: Inbox,
  chose: UserCheck,
  declinedOffer: Ban,
  closed: Ban,
  offerSent: HandCoins,
  withdrew: Ban,
  accepted: UserCheck,
  notChosen: Ban,
  youAccepted: UserCheck,
  paid: CreditCard,
  theyPaid: CreditCard,
  started: Hammer,
  theyStarted: Hammer,
  markedDone: Hourglass,
  theyMarkedDone: Hourglass,
  completed: CircleCheck,
  cancelled: Ban,
  disputed: Scale,
  resolved: Scale,
  reviewed: Star,
}

const target = (links: ListLinks, to: RouteKey, ref?: string) => {
  const base = links[to] ?? links.dashboard ?? "#"
  return ref && to !== "myOffers" && to !== "wallet" ? `${base}/${ref}` : base
}

/** Every notice, newest first: this browser's activity, then the sample ones. Opening one marks it read. */
export function NotificationsView({ t, locale, links }: { t: P; locale: Locale; links: ListLinks }) {
  const n = t.notifications
  const s = useDemo()
  const notices = useMemo(() => noticesView(n, s, locale), [n, s, locale])
  const [tab, setTab] = useState<"all" | "unread">("all")
  const unread = notices.filter((x) => x.unread).length
  const shown = tab === "all" ? notices : notices.filter((x) => x.unread)

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={n.title} className="inline-flex w-fit gap-1 rounded-full bg-paper p-1">
          {(["all", "unread"] as const).map((key) => (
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
              {n.tabs[key]}
              {key === "unread" && <span className="text-body tabular-nums">{formatNumber(unread, locale)}</span>}
            </button>
          ))}
        </div>
        <button type="button" disabled={!unread} onClick={() => markRead("all")} className={cn(btn.outline, btn.small, "disabled:opacity-50")}>
          {n.markAll}
        </button>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-tile bg-paper px-6 py-16 text-center text-16 text-body">{n.empty}</p>
      ) : (
        <ul className="divide-y divide-line rounded-tile border border-line">
          {shown.map((x) => (
            <Notice key={x.id} x={x} href={target(links, x.to, x.ref)} newLabel={n.new} />
          ))}
        </ul>
      )}
    </div>
  )
}

function Notice({ x, href, newLabel }: { x: NoticeView; href: string; newLabel: string }) {
  const Icon = kindIcon[x.kind] ?? BellRing
  return (
    <li>
      <Link href={href} onClick={() => x.unread && markRead([x.id])} className={cn("flex items-start gap-3 px-4 py-4 transition-colors hover:bg-paper sm:px-5", x.unread && "bg-primary-soft/40")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper text-ink">
          <Icon aria-hidden className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-16 text-ink", x.unread && "font-semibold")}>{x.text}</span>
          <span className="mt-0.5 block text-14 text-body">{x.at}</span>
        </span>
        {x.unread && (
          <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-12 font-semibold text-primary">
            <span aria-hidden className="size-2 rounded-full bg-primary" /> {newLabel}
          </span>
        )}
      </Link>
    </li>
  )
}

const todoIcon: Record<string, LucideIcon> = { pay: CreditCard, confirm: Hourglass, choose: Inbox, start: Hammer, finish: KeyRound, reply: UserCheck, review: Star }

/** Dashboard panel: what is waiting on the member right now, across bookings and posts. */
export function TodoList({ t, locale, links }: { t: P; locale: Locale; links: ListLinks }) {
  const s = useDemo()
  const todos = useMemo(() => {
    const bookings = bookingsView(t.bookings.rows, s)
    const posts = postsView(t.myPosts.posts, s, t.postForm.units, locale)
    return todosView(bookings, posts, s)
  }, [t, s, locale])

  if (todos.length === 0) return <p className="rounded-card bg-paper px-4 py-8 text-center text-16 text-body">{t.todo.none}</p>
  return (
    <ul className="grid gap-2">
      {todos.slice(0, 6).map((x) => {
        const Icon = todoIcon[x.kind]
        return (
          <li key={`${x.kind}-${x.id}`} className="flex items-center gap-3 rounded-card border border-line p-3">
            {x.who ? (
              <AvatarPhoto who={x.who} size={40} />
            ) : (
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper text-ink">
                <Icon aria-hidden className="size-4.5" />
              </span>
            )}
            <span className="min-w-0 flex-1 text-16 text-ink">{fill(x.kind === "choose" && x.n === 1 ? t.todo.oneOffer : t.todo.kinds[x.kind], { name: x.name, title: x.title, n: formatNumber(x.n, locale) })}</span>
            <Link href={target(links, x.to, x.ref)} className={cn(btn.solid, btn.small)}>
              {t.todo.go[x.kind]}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
