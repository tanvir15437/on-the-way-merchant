"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { CalendarDays, CircleCheck, CircleX, Clock, Hourglass, MapPin, Percent, Undo2, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { AvatarPhoto } from "@/components/shared/avatar-photo"
import { StatusBadge, type Tone } from "@/components/shared/status-badge"
import { navIcons } from "@/components/site/nav-icons"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { useDemo, type OfferStatus } from "@/lib/demo-store"
import { myOffersView, setMyOfferStatus, type MyOfferView } from "@/lib/market"
import { formatNumber, formatTaka } from "@/lib/money"
import { cn } from "@/lib/utils"
import { btn, DemoControls, fill } from "./bits"
import { StatStrip } from "./stat-strip"

type Tab = "waiting" | "accepted" | "closed"
const tabOf: Record<OfferStatus, Tab> = { waiting: "waiting", accepted: "accepted", declined: "closed", withdrawn: "closed", expired: "closed" }
const look: Record<OfferStatus, { tone: Tone; icon: LucideIcon }> = {
  waiting: { tone: "warning", icon: Hourglass },
  accepted: { tone: "success", icon: CircleCheck },
  declined: { tone: "neutral", icon: CircleX },
  withdrawn: { tone: "neutral", icon: Undo2 },
  expired: { tone: "neutral", icon: Clock },
}

/**
 * Offers the member sent on other people's posts (they "claimed" the work): waiting, accepted (→ the
 * booking) or closed. Sample offers plus the ones sent from For you in this browser.
 */
export function MyOffersView({
  t,
  services,
  locale,
  links,
}: {
  t: Dictionary["portal"]
  services: Dictionary["nav"]["serviceItems"]
  locale: Locale
  links: { bookings: string; messages: string; forYou: string }
}) {
  const o = t.myOffers
  const s = useDemo()
  const offers = useMemo(() => myOffersView(o.items, t.forYou.posts, s, t.match, locale), [o.items, t.forYou.posts, s, t.match, locale])
  const [tab, setTab] = useState<Tab>("waiting")
  const [confirm, setConfirm] = useState<string | null>(null)
  const counts = useMemo(() => {
    const c: Record<Tab, number> = { waiting: 0, accepted: 0, closed: 0 }
    offers.forEach((x) => c[tabOf[x.status]]++)
    return c
  }, [offers])
  const shown = offers.filter((x) => tabOf[x.status] === tab)
  const decided = offers.filter((x) => x.status === "accepted" || x.status === "declined").length
  const rate = decided ? Math.round((counts.accepted / decided) * 100) : 0

  const act = (x: MyOfferView, status: OfferStatus, message: string) => {
    setMyOfferStatus(x, status)
    setConfirm(null)
    toast(message)
  }

  return (
    <div className="grid min-w-0 gap-6 lg:gap-8">
      <StatStrip
        className="xl:grid-cols-3"
        stats={[
          { label: o.stats.waiting, value: formatNumber(counts.waiting, locale), icon: Hourglass },
          { label: o.stats.accepted, value: formatNumber(counts.accepted, locale), icon: CircleCheck },
          { label: o.stats.rate, value: `${formatNumber(rate, locale)}%`, icon: Percent },
        ]}
      />

      <div role="group" aria-label={o.title} className="inline-flex w-fit gap-1 rounded-full bg-paper p-1">
        {(["waiting", "accepted", "closed"] as const).map((key) => (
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
            {o.tabs[key]}
            <span className="text-body tabular-nums">{formatNumber(counts[key], locale)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="grid place-items-center gap-4 rounded-tile bg-paper px-6 py-16 text-center">
          <p className="text-16 text-body">{o.empty[tab]}</p>
          <Link href={links.forYou} className={btn.solid}>
            {o.actions.find}
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {shown.map((x) => {
            const l = look[x.status]
            const Icon = navIcons[x.service]
            return (
              <li key={x.id} className="flex min-w-0 flex-col gap-4 rounded-tile border border-line p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex min-w-0 items-center gap-2 text-14 font-medium text-body">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper text-ink">
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <span className="truncate">{services[x.service].title}</span>
                  </span>
                  <StatusBadge tone={l.tone} icon={l.icon} label={o.status[x.status]} className="shrink-0" />
                </div>

                <div>
                  <h3 className="font-sans text-18 leading-snug font-semibold text-ink">{x.title}</h3>
                  <p className="mt-2 flex items-center gap-2 text-14 text-ink">
                    <AvatarPhoto who={x.who} size={20} /> {fill(o.postedBy, { name: x.name })}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-14 text-ink">
                    <MapPin aria-hidden className="size-4 shrink-0 text-body" /> {x.where}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-14 text-ink">
                    <CalendarDays aria-hidden className="size-4 shrink-0 text-body" /> {x.when}
                  </p>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-12 text-body">{o.yourPrice}</p>
                    <p className="font-display text-32 leading-none font-semibold text-ink tabular-nums">{formatTaka(x.myPrice * 100, locale)}</p>
                  </div>
                  {x.myPrice !== x.price && <p className="text-14 text-body">{fill(o.theirPrice, { price: formatTaka(x.price * 100, locale) })}</p>}
                </div>

                <div className="rounded-card bg-paper px-3 py-2.5">
                  <p className="text-12 text-body">
                    {o.yourNote} · {fill(o.sentAt, { at: x.sentAt })}
                  </p>
                  <p className="mt-0.5 text-14 text-ink">{x.note}</p>
                </div>

                <p className="text-14 text-body">{fill(o.text[x.status], { name: x.name })}</p>

                <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  {x.status === "accepted" && x.bookingId && (
                    <Link href={`${links.bookings}/${x.bookingId}`} className={cn(btn.solid, btn.small)}>
                      {o.actions.booking}
                    </Link>
                  )}
                  {(x.status === "waiting" || x.status === "accepted") && (
                    <Link href={links.messages} className={cn(btn.outline, btn.small)}>
                      {o.actions.message}
                    </Link>
                  )}
                  {(x.status === "declined" || x.status === "expired" || x.status === "withdrawn") && (
                    <Link href={links.forYou} className={cn(btn.outline, btn.small)}>
                      {o.actions.find}
                    </Link>
                  )}
                  {x.status === "waiting" &&
                    (confirm === x.id ? (
                      <span className="ml-auto flex flex-wrap items-center gap-2">
                        <span className="text-14 text-ink">{o.withdrawConfirm}</span>
                        <button type="button" className={cn(btn.danger, btn.small)} onClick={() => act(x, "withdrawn", o.toast.withdrawn)}>
                          {o.actions.withdraw}
                        </button>
                        <button type="button" className={cn(btn.outline, btn.small)} onClick={() => setConfirm(null)}>
                          {t.booking.actions.keep}
                        </button>
                      </span>
                    ) : (
                      <button type="button" className={cn(btn.outline, btn.small, "ml-auto")} onClick={() => setConfirm(x.id)}>
                        {o.actions.withdraw}
                      </button>
                    ))}
                </div>

                {x.status === "waiting" && (
                  <div className="flex flex-wrap gap-2 rounded-card border border-dashed border-line p-3">
                    <button type="button" className={cn(btn.outline, btn.small)} onClick={() => act(x, "accepted", fill(o.toast.accepted, { name: x.name }))}>
                      {fill(o.demoAccept, { name: x.name })}
                    </button>
                    <button type="button" className={cn(btn.outline, btn.small)} onClick={() => act(x, "declined", fill(o.toast.declined, { name: x.name }))}>
                      {fill(o.demoDecline, { name: x.name })}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <DemoControls t={t.demoControls} />
    </div>
  )
}
