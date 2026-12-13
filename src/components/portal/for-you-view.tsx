"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, Bookmark, CalendarDays, Check, Clock, EyeOff, MapPin, Route, SlidersHorizontal, Star, Users } from "lucide-react"
import { toast } from "sonner"
import { AvatarPhoto, type DummyPerson } from "@/components/shared/avatar-photo"
import { navIcons, serviceKeys, type ServiceKey } from "@/components/site/nav-icons"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { formatNumber, formatTaka, previewBreakdown } from "@/lib/money"
import { areaCity, rank, useStoredPrefs, type AreaKey, type Reason, type RouteKey, type Scored } from "@/lib/match"
import { useDemo } from "@/lib/demo-store"
import { requestPerson, sendOffer } from "@/lib/market"
import { cn } from "@/lib/utils"

type F = Dictionary["portal"]["forYou"]
type MT = Dictionary["portal"]["match"]
type Post = F["posts"][number]
type Person = F["people"][number]
type Services = Dictionary["nav"]["serviceItems"]

// DUMMY faces, by position in the list.
const faces: DummyPerson[] = ["woman1", "man2", "woman2", "man3", "woman1", "man1", "woman2", "man2", "woman1", "man3"]
const face = (id: string) => faces[(Number(id.slice(1)) - 1) % faces.length]

const fieldClass =
  "w-full rounded-card border border-line bg-white px-4 text-16 text-ink outline-none placeholder:text-body/70 focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10"

function reasonText(r: Reason, m: MT, services: Services) {
  switch (r.kind) {
    case "service":
      return m.reasons.service.replace("{service}", services[r.value as ServiceKey].title)
    case "need":
      return m.reasons.need.replace("{service}", services[r.value as ServiceKey].title)
    case "area":
      return m.reasons.area.replace("{area}", m.areas[r.value as AreaKey])
    case "route":
      return m.reasons.route
    case "day":
      return m.days[r.value as keyof MT["days"]]
    case "time":
      return m.times[r.value as keyof MT["times"]]
    case "price":
      return m.reasons.price
  }
}

/** "92% match": green from 80 up, plain below. Text always says the number. */
export function ScoreBadge({ score, m, locale }: { score: number; m: MT; locale: Locale }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-14 font-semibold tabular-nums",
        score >= 80 ? "bg-success-soft text-success" : score >= 60 ? "bg-info-soft text-info" : "bg-paper text-body",
      )}
    >
      <span aria-hidden className="relative size-3.5 rounded-full bg-current/20">
        <span className="absolute inset-0 rounded-full bg-current" style={{ clipPath: `inset(${100 - score}% 0 0 0)` }} />
      </span>
      {m.score.replace("{n}", formatNumber(score, locale))}
    </span>
  )
}

function Place({ area, route, m }: { area: string; route: string; m: MT }) {
  if (area)
    return (
      <span className="inline-flex items-center gap-1.5">
        <MapPin aria-hidden className="size-4 shrink-0 text-body" /> {m.areas[area as AreaKey]}, {m.cities[areaCity[area as AreaKey]]}
      </span>
    )
  if (route)
    return (
      <span className="inline-flex items-center gap-1.5">
        <Route aria-hidden className="size-4 shrink-0 text-body" /> {m.routes[route as RouteKey]}
      </span>
    )
  return null
}

function Reasons({ reasons, t, m, services }: { reasons: Reason[]; t: F; m: MT; services: Services }) {
  return (
    <div>
      <p className="text-12 font-semibold tracking-wide text-body uppercase">{t.why}</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {reasons.map((r) => (
          <li key={r.kind} className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-12 font-medium text-ink">
            <Check aria-hidden className="size-3 text-success" strokeWidth={3} />
            {reasonText(r, m, services)}
          </li>
        ))}
      </ul>
    </div>
  )
}

function SaveButton({ on, onClick, t }: { on: boolean; onClick: () => void; t: F }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={on ? t.actions.saved : t.actions.save}
      title={on ? t.actions.saved : t.actions.save}
      className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
    >
      <Bookmark aria-hidden className={cn("size-4", on && "fill-current")} />
    </button>
  )
}

const solid = "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-14 font-medium whitespace-nowrap text-white transition-opacity hover:opacity-90 disabled:bg-success-soft disabled:text-success disabled:opacity-100"
const outline = "inline-flex h-10 items-center justify-center rounded-full border border-line px-4 text-14 font-medium whitespace-nowrap text-ink transition-colors hover:bg-paper"

/**
 * "For you": posts that need what you offer and people who offer what you need, ranked from the saved
 * preferences, each with its match score and the reasons. Offers, saves and hides stay on this page (demo).
 */
export function ForYouView({
  t,
  m,
  services,
  messagesHref,
  prefsHref,
  locale,
  reach,
}: {
  t: F
  m: MT
  services: Services
  messagesHref: string
  prefsHref: string
  locale: Locale
  reach: { shown: number; views: number }
}) {
  const [prefs] = useStoredPrefs()
  const [tab, setTab] = useState<"posts" | "people">("posts")
  const [service, setService] = useState<"all" | ServiceKey>("all")
  const [sort, setSort] = useState<"best" | "newest" | "price">("best")
  const [hidden, setHidden] = useState<string[]>([])
  const [saved, setSaved] = useState<string[]>([])
  const demo = useDemo()
  const [asked, setAsked] = useState<string[]>([])
  const [offerFor, setOfferFor] = useState<Post | null>(null)
  const [offerPrice, setOfferPrice] = useState("")
  const [offerNote, setOfferNote] = useState("")

  const posts = useMemo(() => {
    const list = rank(t.posts, prefs, "offers").filter((s) => !hidden.includes(s.item.id) && (service === "all" || s.item.service === service))
    if (sort === "newest") return [...list].sort((a, b) => a.item.age - b.item.age)
    if (sort === "price") return [...list].sort((a, b) => b.item.price - a.item.price)
    return list
  }, [t.posts, prefs, hidden, service, sort])
  const people = useMemo(
    () => rank(t.people, prefs, "needs").filter((s) => !hidden.includes(s.item.id) && (service === "all" || s.item.service === service)),
    [t.people, prefs, hidden, service],
  )

  const toggleSave = (id: string) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const hide = (id: string) => {
    setHidden((h) => [...h, id])
    toast(t.actions.hidden, { action: { label: t.actions.undo, onClick: () => setHidden((h) => h.filter((x) => x !== id)) } })
  }
  const openOffer = (p: Post) => {
    setOfferFor(p)
    setOfferPrice(String(p.price))
    setOfferNote("")
  }
  const offerTaka = Number(offerPrice.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[^\d]/g, "")) || 0

  const chips = (keys: string[], label: (k: string) => string) =>
    keys.length ? keys.map(label).join(", ") : "—"

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      <div className="grid min-w-0 content-start gap-5 xl:col-span-2">
        {/* what the matching uses */}
        <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-tile bg-paper p-4 sm:p-5">
          <dl className="grid min-w-0 flex-1 basis-80 gap-x-6 gap-y-2 text-14 sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="text-body">{t.offerLabel}</dt>
              <dd className="font-medium text-ink">{chips(prefs.offers, (k) => services[k as ServiceKey].title)}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-body">{t.needLabel}</dt>
              <dd className="font-medium text-ink">{chips(prefs.needs, (k) => services[k as ServiceKey].title)}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-body">{t.whereLabel}</dt>
              <dd className="font-medium text-ink">
                {chips([...prefs.areas.map((a) => m.areas[a]), ...prefs.routes.map((r) => m.routes[r])], (x) => x)}
              </dd>
            </div>
          </dl>
          <Link href={prefsHref} className={cn(outline, "gap-2 bg-white")}>
            <SlidersHorizontal aria-hidden className="size-4" /> {t.editPrefs}
          </Link>
        </section>

        {/* tabs + filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label={t.title} className="inline-flex w-fit gap-1 rounded-full bg-paper p-1">
            {(["posts", "people"] as const).map((key) => (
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
                {t.tabs[key]}
                <span className="text-body tabular-nums">{formatNumber(key === "posts" ? posts.length : people.length, locale)}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <select
              aria-label={t.allServices}
              value={service}
              onChange={(e) => setService(e.target.value as "all" | ServiceKey)}
              className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-14 font-medium text-ink outline-none focus-visible:border-ink sm:flex-none"
            >
              <option value="all">{t.allServices}</option>
              {serviceKeys.map((k) => (
                <option key={k} value={k}>
                  {services[k].title}
                </option>
              ))}
            </select>
            {tab === "posts" && (
              <select
                aria-label={t.sort.best}
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-14 font-medium text-ink outline-none focus-visible:border-ink sm:flex-none"
              >
                {(["best", "newest", "price"] as const).map((k) => (
                  <option key={k} value={k}>
                    {t.sort[k]}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {(tab === "posts" ? posts.length : people.length) === 0 ? (
          <div className="grid place-items-center gap-4 rounded-tile bg-paper px-6 py-16 text-center">
            <p className="max-w-md text-16 text-body">{t.empty}</p>
            <Link href={prefsHref} className={solid}>
              {t.editPrefs}
            </Link>
          </div>
        ) : tab === "posts" ? (
          <ul className="grid gap-4">
            {posts.map((s) => (
              <PostCard
                key={s.item.id}
                s={s}
                t={t}
                m={m}
                services={services}
                locale={locale}
                messagesHref={messagesHref}
                saved={saved.includes(s.item.id)}
                sent={!!demo.sent[s.item.id]}
                onSave={() => toggleSave(s.item.id)}
                onHide={() => hide(s.item.id)}
                onOffer={() => openOffer(s.item)}
              />
            ))}
          </ul>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {people.map((s) => (
              <PersonCard
                key={s.item.id}
                s={s}
                t={t}
                m={m}
                services={services}
                locale={locale}
                messagesHref={messagesHref}
                saved={saved.includes(s.item.id)}
                sent={asked.includes(s.item.id)}
                onSave={() => toggleSave(s.item.id)}
                onAsk={() => {
                  const p = s.item
                  const where = p.area ? m.areas[p.area as keyof MT["areas"]] : m.routes[p.route as keyof MT["routes"]]
                  requestPerson(p, `${services[p.service as ServiceKey].title} · ${p.name}`, where ?? "")
                  setAsked((x) => [...x, p.id])
                  toast.success(t.asked)
                }}
              />
            ))}
          </ul>
        )}
      </div>

      {/* you, as others see you in their suggestions */}
      <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">
        <section className="rounded-tile border border-line p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-sans text-20 font-semibold tracking-heading text-ink">
            <Users aria-hidden className="size-5" /> {t.reach.title}
          </h2>
          {prefs.suggestMe ? (
            <>
              <dl className="mt-5 grid grid-cols-2 gap-3">
                <div className="flex flex-col-reverse rounded-card bg-paper p-4">
                  <dt className="mt-1 text-14 text-body">{t.reach.shown}</dt>
                  <dd className="font-display text-32 leading-none font-semibold text-ink tabular-nums">{formatNumber(reach.shown, locale)}</dd>
                </div>
                <div className="flex flex-col-reverse rounded-card bg-paper p-4">
                  <dt className="mt-1 text-14 text-body">{t.reach.views}</dt>
                  <dd className="font-display text-32 leading-none font-semibold text-ink tabular-nums">{formatNumber(reach.views, locale)}</dd>
                </div>
              </dl>
              <p className="mt-5 text-14 font-semibold text-ink">{t.reach.recent}</p>
              <ul className="mt-2 grid grid-cols-1">
                {t.reach.list.map((r, i) => (
                  <li key={r.name} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                    <AvatarPhoto who={faces[i]} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-16 font-semibold text-ink">{r.name}</span>
                      <span className="block truncate text-14 text-body">{r.need}</span>
                    </span>
                    <Link href={messagesHref} className={cn(outline, "px-3")}>
                      {t.actions.message}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="mt-4 grid gap-4 rounded-card bg-paper p-4">
              <p className="flex gap-2 text-14 text-ink">
                <EyeOff aria-hidden className="mt-0.5 size-4 shrink-0" /> {t.reach.off}
              </p>
              <Link href={prefsHref} className={cn(solid, "w-fit")}>
                {t.editPrefs}
              </Link>
            </div>
          )}
        </section>
      </aside>

      <Sheet open={!!offerFor} onOpenChange={(o) => !o && setOfferFor(null)}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto bg-white p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          {offerFor && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendOffer(offerFor, offerTaka, offerNote.trim())
                setOfferFor(null)
                toast.success(t.sheet.sent)
              }}
              className="grid"
            >
              <div className="border-b border-line p-5 pr-14">
                <SheetTitle className="font-sans text-20 font-semibold text-ink">{t.sheet.title}</SheetTitle>
                <SheetDescription className="mt-1 text-14 text-body">
                  {offerFor.title} · {t.postedBy.replace("{name}", offerFor.name)}
                </SheetDescription>
              </div>
              <div className="grid gap-5 p-5">
                <label className="grid gap-2">
                  <span className="text-14 font-medium text-ink">{t.sheet.price}</span>
                  <input
                    inputMode="numeric"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    className={cn(fieldClass, "h-14 font-display text-32 font-semibold tabular-nums")}
                  />
                  {offerTaka > 0 && (
                    <span className="text-14 text-body">{t.sheet.keep.replace("{amount}", formatTaka(previewBreakdown(offerTaka * 100).workerGets, locale))}</span>
                  )}
                </label>
                <label className="grid gap-2">
                  <span className="text-14 font-medium text-ink">{t.sheet.note}</span>
                  <textarea
                    rows={4}
                    value={offerNote}
                    onChange={(e) => setOfferNote(e.target.value)}
                    placeholder={t.sheet.notePlaceholder}
                    className={cn(fieldClass, "resize-y py-3")}
                  />
                </label>
                <button type="submit" disabled={offerTaka <= 0} className={cn(solid, "h-12 text-16 disabled:bg-line disabled:text-body")}>
                  {t.sheet.send}
                </button>
              </div>
            </form>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function PostCard({
  s,
  t,
  m,
  services,
  locale,
  messagesHref,
  saved,
  sent,
  onSave,
  onHide,
  onOffer,
}: {
  s: Scored<Post>
  t: F
  m: MT
  services: Services
  locale: Locale
  messagesHref: string
  saved: boolean
  sent: boolean
  onSave: () => void
  onHide: () => void
  onOffer: () => void
}) {
  const p = s.item
  const Icon = navIcons[p.service as ServiceKey]
  return (
    <li className="grid min-w-0 gap-4 rounded-tile border border-line p-5">
      <div className="flex items-center gap-3">
        <AvatarPhoto who={face(p.id)} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-16 font-semibold text-ink">{p.name}</p>
          <p className="flex items-center gap-1.5 text-14 text-body">
            <Clock aria-hidden className="size-3.5" /> {p.posted}
          </p>
        </div>
        <ScoreBadge score={s.score} m={m} locale={locale} />
      </div>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="min-w-0">
          <h3 className="font-sans text-18 leading-snug font-semibold text-ink">{p.title}</h3>
          <p className="mt-1 text-14 text-body">{p.note}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-14 text-ink">
            <span className="inline-flex items-center gap-1.5">
              <Icon aria-hidden className="size-4 shrink-0 text-body" /> {services[p.service as ServiceKey].title}
            </span>
            <Place area={p.area} route={p.route} m={m} />
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden className="size-4 shrink-0 text-body" /> {p.when}
            </span>
          </p>
        </div>
        <p className="font-display text-32 leading-none font-semibold whitespace-nowrap text-ink tabular-nums sm:text-right">{formatTaka(p.price * 100, locale)}</p>
      </div>

      <Reasons reasons={s.reasons} t={t} m={m} services={services} />

      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <button type="button" onClick={onOffer} disabled={sent} className={solid}>
          {sent ? (
            <>
              <Check aria-hidden className="size-4" /> {t.actions.offerSent}
            </>
          ) : (
            t.actions.offer
          )}
        </button>
        <Link href={messagesHref} className={outline}>
          {t.actions.message}
        </Link>
        <span className="ml-auto flex gap-2">
          <SaveButton on={saved} onClick={onSave} t={t} />
          <button
            type="button"
            onClick={onHide}
            aria-label={t.actions.hide}
            title={t.actions.hide}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper"
          >
            <EyeOff aria-hidden className="size-4" />
          </button>
        </span>
      </div>
    </li>
  )
}

function PersonCard({
  s,
  t,
  m,
  services,
  locale,
  messagesHref,
  saved,
  sent,
  onSave,
  onAsk,
}: {
  s: Scored<Person>
  t: F
  m: MT
  services: Services
  locale: Locale
  messagesHref: string
  saved: boolean
  sent: boolean
  onSave: () => void
  onAsk: () => void
}) {
  const p = s.item
  const Icon = navIcons[p.service as ServiceKey]
  return (
    <li className="flex min-w-0 flex-col gap-4 rounded-tile border border-line p-5">
      <div className="flex items-start gap-3">
        <AvatarPhoto who={face(p.id)} size={52} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-18 font-semibold text-ink">{p.name}</p>
          <p className="flex items-center gap-1.5 text-14 text-body">
            <Star aria-hidden className="size-3.5 fill-warning text-warning" />
            <span className="font-medium text-ink">{formatNumber(p.rating, locale)}</span> · {t.jobs.replace("{n}", formatNumber(p.jobs, locale))}
          </p>
        </div>
        <ScoreBadge score={s.score} m={m} locale={locale} />
      </div>
      <p className="text-16 text-ink">{p.headline}</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1.5 text-14 text-ink">
        <span className="inline-flex items-center gap-1.5">
          <Icon aria-hidden className="size-4 shrink-0 text-body" /> {services[p.service as ServiceKey].title}
        </span>
        <Place area={p.area} route={p.route} m={m} />
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays aria-hidden className="size-4 shrink-0 text-body" /> {p.available}
        </span>
      </p>
      <p className="font-display text-24 leading-none font-semibold text-ink tabular-nums">{t.from.replace("{price}", formatTaka(p.price * 100, locale))}</p>
      <Reasons reasons={s.reasons} t={t} m={m} services={services} />
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <button type="button" onClick={onAsk} disabled={sent} className={solid}>
          {sent ? (
            <>
              <Check aria-hidden className="size-4" /> {t.actions.requested}
            </>
          ) : (
            t.actions.ask
          )}
        </button>
        <Link href={messagesHref} className={outline}>
          {t.actions.message}
        </Link>
        <span className="ml-auto">
          <SaveButton on={saved} onClick={onSave} t={t} />
        </span>
      </div>
    </li>
  )
}

/** Dashboard panel: the three best-matching posts, linking to the full list. */
export function TopMatches({ t, m, forYouHref, locale }: { t: F; m: MT; forYouHref: string; locale: Locale }) {
  const [prefs] = useStoredPrefs()
  const top = useMemo(() => rank(t.posts, prefs, "offers").slice(0, 3), [t.posts, prefs])
  if (top.length === 0) return <p className="rounded-card bg-paper px-4 py-8 text-center text-14 text-body">{t.empty}</p>
  return (
    <ul className="grid gap-3 lg:grid-cols-3">
      {top.map((s) => {
        const Icon = navIcons[s.item.service as ServiceKey]
        return (
          <li key={s.item.id}>
            <Link href={forYouHref} className="group flex h-full flex-col gap-3 rounded-card border border-line p-4 transition-colors hover:bg-paper">
              <span className="flex items-center justify-between gap-2">
                <span className="grid size-9 place-items-center rounded-full bg-paper text-ink group-hover:bg-white">
                  <Icon aria-hidden className="size-4" />
                </span>
                <ScoreBadge score={s.score} m={m} locale={locale} />
              </span>
              <span className="text-16 leading-snug font-semibold text-ink">{s.item.title}</span>
              <span className="text-14 text-body">
                <Place area={s.item.area} route={s.item.route} m={m} />
              </span>
              <span className="mt-auto flex items-center justify-between gap-2">
                <span className="font-display text-24 leading-none font-semibold text-ink tabular-nums">{formatTaka(s.item.price * 100, locale)}</span>
                <ArrowRight aria-hidden className="size-4 text-ink transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
