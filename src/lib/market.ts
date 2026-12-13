"use client"

import type { DummyPerson } from "@/components/shared/avatar-photo"
import type { TaskStatus } from "@/components/shared/status-badge"
import type { ServiceKey } from "@/components/site/nav-icons"
import type { RouteKey } from "@/config/routes"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import {
  newId,
  update,
  withEvent,
  type DemoState,
  type EventKind,
  type OfferStatus,
  type PostStatus,
  type Role,
  type StoredBooking,
} from "./demo-store"

/**
 * The marketplace as the member sees it: the sample data from the dictionary with this browser's
 * changes on top (see demo-store). Every page reads these views, so a step taken on one page shows on all.
 */

type Portal = Dictionary["portal"]
type SeedRow = Portal["bookings"]["rows"][number]
type SeedPost = Portal["myPosts"]["posts"][number]

// ---------- Bookings ----------

export type BookingView = {
  id: string
  service: ServiceKey
  role: Role
  name: string
  who: DummyPerson
  phone: string
  title: string
  message: string
  messageAt: string
  where: string
  when: string
  status: TaskStatus
  amount: number
  postId?: string
  isNew: boolean
}

function storedToView(b: StoredBooking, s: DemoState): BookingView {
  return {
    id: b.id,
    service: b.service,
    role: b.role,
    name: b.name,
    who: b.who,
    phone: "",
    title: b.title,
    message: "",
    messageAt: "",
    where: b.where,
    when: b.when,
    status: s.bookingStatus[b.id] ?? b.status,
    amount: b.amount,
    postId: b.postId,
    isNew: true,
  }
}

export function bookingsView(rows: SeedRow[], s: DemoState): BookingView[] {
  const created = s.bookings.map((b) => storedToView(b, s))
  const seeded = rows.map((r) => ({
    ...r,
    service: r.service as ServiceKey,
    role: r.role as Role,
    who: r.who as DummyPerson,
    status: s.bookingStatus[r.id] ?? (r.status as TaskStatus),
    isNew: false,
  }))
  return [...created, ...seeded]
}

/** Six digits the requester gives when the work is done. DEMO: made from the booking id. */
export function releaseCode(id: string) {
  let h = 7
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 1_000_000
  return String(100000 + (h % 900000))
}

/** Statuses in the normal order, for the progress steps. */
export const flowSteps: TaskStatus[] = ["open", "assigned", "funded", "in_progress", "awaiting_confirmation", "completed"]

/** Which event a step makes, from the member's side: [I did it, they did it]. */
const stepEvents: Partial<Record<TaskStatus, [EventKind, EventKind]>> = {
  assigned: ["youAccepted", "accepted"],
  funded: ["paid", "theyPaid"],
  in_progress: ["started", "theyStarted"],
  awaiting_confirmation: ["markedDone", "theyMarkedDone"],
  completed: ["completed", "completed"],
  cancelled: ["cancelled", "cancelled"],
  disputed: ["disputed", "disputed"],
  resolved: ["resolved", "resolved"],
}

/**
 * Move a booking to a new status. `byMe`: the member did it (false for the demo buttons that act for
 * the other person). Keeps the post it came from in step: complete → post done; cancelled → post live again.
 */
export function setBookingStatus(b: BookingView, status: TaskStatus, byMe: boolean) {
  update((s) => {
    let next: DemoState = { ...s, bookingStatus: { ...s.bookingStatus, [b.id]: status } }
    const kinds = stepEvents[status]
    if (kinds) next = withEvent(next, { kind: kinds[byMe ? 0 : 1], name: b.name, title: b.title, to: "bookings", ref: b.id })
    const postId = b.postId ?? Object.keys(s.postBooking).find((p) => s.postBooking[p] === b.id)
    if (postId && status === "completed") next.postPatch = { ...next.postPatch, [postId]: { ...next.postPatch[postId], status: "done" } }
    if (postId && status === "cancelled") {
      next.postBooking = Object.fromEntries(Object.entries(next.postBooking).filter(([k]) => k !== postId))
      next.postPatch = { ...next.postPatch, [postId]: { ...next.postPatch[postId], status: "live" } }
      const stored = s.bookings.find((x) => x.id === b.id)
      if (stored?.offerId) next.offerState = { ...next.offerState, [`${postId}/${stored.offerId}`]: "declined" }
    }
    // an offer the member sent that became this booking
    const sentKey = Object.keys(s.sent).find((k) => s.sent[k].bookingId === b.id)
    if (sentKey && status === "cancelled") next.sent = { ...next.sent, [sentKey]: { ...s.sent[sentKey], status: "withdrawn" } }
    return next
  })
}

export function saveReview(b: BookingView, rating: number, text: string) {
  update((s) => withEvent({ ...s, reviews: { ...s.reviews, [b.id]: { rating, text } } }, { kind: "reviewed", name: b.name, title: b.title, to: "bookings", ref: b.id }))
}

// ---------- My posts (the member is the poster) ----------

export type OfferView = { id: string; name: string; who: DummyPerson; note: string; price: number; rating: number; jobs: number; state: "waiting" | "chosen" | "declined" }

export type PostView = {
  id: string
  service: ServiceKey
  title: string
  details: string
  where: string
  when: string
  price: number
  unit: string
  status: PostStatus
  views: number
  posted: string
  createdAt?: number
  offers: OfferView[]
  picked?: string
  bookingId?: string
  isNew: boolean
}

/** "3 minutes ago" in the reader's language. */
export function timeAgo(at: number, locale: Locale) {
  const rtf = new Intl.RelativeTimeFormat(locale === "bn" ? "bn-BD" : "en", { numeric: "auto" })
  const min = Math.round((Date.now() - at) / 60000)
  if (min < 60) return rtf.format(-Math.max(min, 0), "minute")
  const h = Math.round(min / 60)
  if (h < 24) return rtf.format(-h, "hour")
  return rtf.format(-Math.round(h / 24), "day")
}

export function postsView(seed: SeedPost[], s: DemoState, units: Record<string, string>, locale: Locale): PostView[] {
  const decide = (postId: string, offers: OfferView[]): OfferView[] =>
    offers.map((o) => ({ ...o, state: s.offerState[`${postId}/${o.id}`] ?? "waiting" }))
  const extras = (postId: string): OfferView[] =>
    (s.extraOffers[postId] ?? []).map((o) => ({ id: o.id, name: o.name, who: o.who, note: o.note, price: o.price, rating: o.rating, jobs: o.jobs, state: "waiting" as const }))

  const created: PostView[] = s.posts.map((p) => {
    const patched = { ...p, ...s.postPatch[p.id] }
    const offers = decide(p.id, extras(p.id))
    const bookingId = s.postBooking[p.id]
    return {
      ...patched,
      unit: units[p.service] ?? "",
      views: offers.length * 7 + (patched.status === "live" ? 3 : 0),
      posted: timeAgo(p.createdAt, locale),
      offers,
      picked: offers.find((o) => o.state === "chosen")?.name,
      bookingId,
      isNew: true,
    }
  })
  const seeded: PostView[] = seed
    .filter((p) => !s.deletedPosts.includes(p.id))
    .map((p) => {
      const patch = s.postPatch[p.id] ?? {}
      const offers = decide(p.id, [...extras(p.id), ...p.offers.map((o) => ({ ...o, who: o.who as DummyPerson, state: "waiting" as const }))])
      const chosen = offers.find((o) => o.state === "chosen")?.name
      const bookingId = s.postBooking[p.id] ?? ("bookingId" in p ? (p.bookingId as string) : undefined)
      return {
        id: p.id,
        service: p.service as ServiceKey,
        title: patch.title ?? p.title,
        details: patch.details ?? "",
        where: patch.where ?? p.where,
        when: patch.when ?? p.when,
        price: patch.price ?? p.price,
        unit: p.unit,
        status: (patch.status ?? p.status) as PostStatus,
        views: p.views,
        posted: p.posted,
        offers,
        picked: chosen ?? ("picked" in p ? (p.picked as string) : undefined),
        bookingId: patch.status === "live" ? undefined : bookingId,
        isNew: false,
      }
    })
  return [...created, ...seeded]
}

export function patchPost(post: PostView, patch: Partial<PostView>, event?: EventKind) {
  update((s) => {
    const fields = { ...patch } as Record<string, unknown>
    let next: DemoState
    if (post.isNew) next = { ...s, posts: s.posts.map((p) => (p.id === post.id ? ({ ...p, ...fields } as typeof p) : p)) }
    else next = { ...s, postPatch: { ...s.postPatch, [post.id]: { ...s.postPatch[post.id], ...fields } } }
    return event ? withEvent(next, { kind: event, title: (patch.title as string) ?? post.title, to: "myPosts", ref: post.id }) : next
  })
}

export function deletePost(post: PostView) {
  update((s) => (post.isNew ? { ...s, posts: s.posts.filter((p) => p.id !== post.id) } : { ...s, deletedPosts: [...s.deletedPosts, post.id] }))
}

/** Ride and send posts offer space: whoever books pays the member. Task and flat posts ask for help: the member pays. */
export const posterRole = (service: ServiceKey): Role => (service === "send" || service === "ride" ? "doing" : "requested")

/** The member picks one offer: a booking starts (accepted, waiting for payment) and the other offers are declined. */
export function chooseOffer(post: PostView, offer: OfferView): string {
  const id = newId("n")
  update((s) => {
    const offerState = { ...s.offerState }
    post.offers.forEach((o) => (offerState[`${post.id}/${o.id}`] = o.id === offer.id ? "chosen" : "declined"))
    const booking: StoredBooking = {
      id,
      service: post.service,
      role: posterRole(post.service),
      name: offer.name,
      who: offer.who,
      title: post.title,
      where: post.where,
      when: post.when,
      amount: offer.price,
      status: "assigned",
      postId: post.id,
      offerId: offer.id,
      createdAt: Date.now(),
    }
    let next: DemoState = { ...s, offerState, bookings: [booking, ...s.bookings], postBooking: { ...s.postBooking, [post.id]: id } }
    next = post.isNew
      ? { ...next, posts: next.posts.map((p) => (p.id === post.id ? { ...p, status: "picked" } : p)) }
      : { ...next, postPatch: { ...next.postPatch, [post.id]: { ...next.postPatch[post.id], status: "picked" } } }
    return withEvent(next, { kind: "chose", name: offer.name, title: post.title, to: "bookings", ref: id })
  })
  return id
}

export function declineOffer(post: PostView, offer: OfferView) {
  update((s) =>
    withEvent({ ...s, offerState: { ...s.offerState, [`${post.id}/${offer.id}`]: "declined" } }, { kind: "declinedOffer", name: offer.name, title: post.title, to: "myPosts", ref: post.id }),
  )
}

// ---------- My offers (the member claimed someone else's post) ----------

export type MyOfferView = {
  id: string
  service: ServiceKey
  title: string
  name: string
  who: DummyPerson
  where: string
  when: string
  price: number
  myPrice: number
  note: string
  sentAt: string
  at: number
  status: OfferStatus
  /** The member's side if accepted: For you posts need what the member does; a sample ride offer asks for a seat. */
  role: Role
  bookingId?: string
}

type ForYouPost = Portal["forYou"]["posts"][number]
const forYouFaces: DummyPerson[] = ["woman1", "man2", "woman2", "man3", "man1"]

export function myOffersView(seed: Portal["myOffers"]["items"], forYou: ForYouPost[], s: DemoState, m: Portal["match"], locale: Locale): MyOfferView[] {
  const fromForYou: MyOfferView[] = forYou
    .filter((p) => s.sent[p.id])
    .map((p, i) => {
      const sent = s.sent[p.id]
      return {
        id: p.id,
        service: p.service as ServiceKey,
        title: p.title,
        name: p.name,
        who: forYouFaces[i % forYouFaces.length],
        where: p.area ? (m.areas[p.area as keyof typeof m.areas] ?? p.area) : (m.routes[p.route as keyof typeof m.routes] ?? p.route),
        when: p.when,
        price: p.price,
        myPrice: sent.price,
        note: sent.note,
        sentAt: timeAgo(sent.at, locale),
        at: sent.at,
        status: sent.status,
        role: "doing" as Role,
        bookingId: sent.bookingId,
      }
    })
    .sort((a, b) => b.at - a.at)
  const seeded: MyOfferView[] = seed.map((o) => {
    const sent = s.sent[o.id]
    return {
      ...o,
      service: o.service as ServiceKey,
      who: o.who as DummyPerson,
      at: 0,
      status: (sent?.status ?? o.status) as OfferStatus,
      role: (o.service === "ride" ? "requested" : "doing") as Role,
      bookingId: sent?.bookingId ?? ("bookingId" in o ? (o.bookingId as string) : undefined),
    }
  })
  return [...fromForYou, ...seeded]
}

export function sendOffer(post: ForYouPost, price: number, note: string) {
  update((s) =>
    withEvent({ ...s, sent: { ...s.sent, [post.id]: { price, note, at: Date.now(), status: "waiting" } } }, { kind: "offerSent", name: post.name, title: post.title, to: "myOffers" }),
  )
}

type Person = Portal["forYou"]["people"][number]

/** "Ask to book" a suggested person: a booking request they still have to accept. */
export function requestPerson(person: Person, title: string, where: string) {
  const id = newId("n")
  update((s) => {
    const booking: StoredBooking = {
      id,
      service: person.service as ServiceKey,
      role: "requested",
      name: person.name,
      who: forYouFaces[(person.name.length + 1) % forYouFaces.length],
      title,
      where,
      when: person.available,
      amount: person.price,
      status: "open",
      createdAt: Date.now(),
    }
    return { ...s, bookings: [booking, ...s.bookings] }
  })
  return id
}

export function setMyOfferStatus(o: MyOfferView, status: OfferStatus) {
  update((s) => {
    const prev = s.sent[o.id] ?? { price: o.myPrice, note: o.note, at: o.at, status: o.status }
    let next: DemoState = { ...s, sent: { ...s.sent, [o.id]: { ...prev, status } } }
    if (status === "accepted") {
      const id = newId("n")
      const booking: StoredBooking = {
        id,
        service: o.service,
        role: o.role,
        name: o.name,
        who: o.who,
        title: o.title,
        where: o.where,
        when: o.when,
        amount: o.myPrice,
        status: "assigned",
        createdAt: Date.now(),
      }
      next = { ...next, bookings: [booking, ...next.bookings], sent: { ...next.sent, [o.id]: { ...prev, status, bookingId: id } } }
      return withEvent(next, { kind: "accepted", name: o.name, title: o.title, to: "bookings", ref: id })
    }
    const kind: EventKind = status === "withdrawn" ? "withdrew" : "notChosen"
    return withEvent(next, { kind, name: o.name, title: o.title, to: "myOffers" })
  })
}

// ---------- Activity and to-dos ----------

export type NoticeView = { id: string; kind: string; text: string; at: string; time: number; unread: boolean; to: RouteKey; ref?: string }

export function noticesView(t: Portal["notifications"], s: DemoState, locale: Locale): NoticeView[] {
  const fill = (text: string, e: { name?: string; title?: string }) => text.replace("{name}", e.name ?? "").replace("{title}", e.title ?? "")
  const fromEvents = s.events.map((e) => ({
    id: e.id,
    kind: e.kind,
    text: fill(t.kinds[e.kind], e),
    at: timeAgo(e.at, locale),
    time: e.at,
    unread: e.at > s.readAt && !s.readIds.includes(e.id),
    to: e.to,
    ref: e.ref,
  }))
  const seeded = t.items.map((n) => ({
    ...n,
    time: 0,
    to: n.to as RouteKey,
    unread: n.unread && s.readAt === 0 && !s.readIds.includes(n.id),
  }))
  return [...fromEvents, ...seeded]
}

export function markRead(ids: string[] | "all") {
  update((s) => (ids === "all" ? { ...s, readAt: Date.now(), readIds: [] } : { ...s, readIds: [...new Set([...s.readIds, ...ids])] }))
}

export type TodoKind = keyof Portal["todo"]["kinds"]
export type TodoView = { id: string; kind: TodoKind; name: string; title: string; n: number; to: RouteKey; ref: string; who?: DummyPerson }

/** What is waiting on the member, most urgent first. */
export function todosView(bookings: BookingView[], posts: PostView[], s: DemoState): TodoView[] {
  const order: TodoKind[] = ["confirm", "pay", "reply", "finish", "start", "choose", "review"]
  const list: TodoView[] = []
  for (const b of bookings) {
    const base = { id: `${b.id}`, name: b.name, title: b.title, n: 0, to: "bookings" as RouteKey, ref: b.id, who: b.who }
    const mine = b.role === "requested"
    if (mine && b.status === "assigned") list.push({ ...base, kind: "pay" })
    else if (mine && b.status === "awaiting_confirmation") list.push({ ...base, kind: "confirm" })
    else if (!mine && b.status === "open") list.push({ ...base, kind: "reply" })
    else if (!mine && b.status === "funded") list.push({ ...base, kind: "start" })
    else if (!mine && b.status === "in_progress") list.push({ ...base, kind: "finish" })
    else if (b.isNew && b.status === "completed" && !s.reviews[b.id]) list.push({ ...base, kind: "review" })
  }
  for (const p of posts) {
    const waiting = p.offers.filter((o) => o.state === "waiting").length
    if (p.status === "live" && waiting > 0) list.push({ id: p.id, kind: "choose", name: "", title: p.title, n: waiting, to: "myPosts", ref: p.id })
  }
  return list.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))
}
