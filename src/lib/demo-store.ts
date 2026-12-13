"use client"

import { useSyncExternalStore } from "react"
import type { DummyPerson } from "@/components/shared/avatar-photo"
import type { TaskStatus } from "@/components/shared/status-badge"
import type { ServiceKey } from "@/components/site/nav-icons"
import type { RouteKey } from "@/config/routes"

/**
 * DEMO store for the merchant dashboard until the API exists.
 *
 * The sample posts, bookings and offers live in the dictionaries (so they read well in both languages).
 * This store keeps only what the member DID in this browser: posts they created, offers they sent,
 * who they chose, every booking step, reviews and the activity feed. It is saved in localStorage, so a
 * flow can be walked through across pages and reloads. "Reset demo data" clears it.
 *
 * When the API arrives, each `update` call below becomes a request, and the views read server data instead.
 */

export type PostStatus = "live" | "picked" | "draft" | "done" | "expired" | "closed"
export type OfferStatus = "waiting" | "accepted" | "declined" | "withdrawn" | "expired"
export type Role = "requested" | "doing"

export type StoredPost = {
  id: string
  service: ServiceKey
  title: string
  details: string
  where: string
  when: string
  price: number
  status: PostStatus
  createdAt: number
}

export type StoredOffer = { id: string; name: string; who: DummyPerson; note: string; price: number; rating: number; jobs: number; at: number }

/** An offer the member sent. Key: the For you post id, or the sample offer id it changes. */
export type SentOffer = { price: number; note: string; at: number; status: OfferStatus; bookingId?: string }

export type StoredBooking = {
  id: string
  service: ServiceKey
  role: Role
  name: string
  who: DummyPerson
  title: string
  where: string
  when: string
  amount: number
  status: TaskStatus
  postId?: string
  offerId?: string
  createdAt: number
}

export type EventKind =
  | "posted"
  | "draft"
  | "offerIn"
  | "chose"
  | "declinedOffer"
  | "closed"
  | "offerSent"
  | "withdrew"
  | "accepted"
  | "notChosen"
  | "youAccepted"
  | "paid"
  | "theyPaid"
  | "started"
  | "theyStarted"
  | "markedDone"
  | "theyMarkedDone"
  | "completed"
  | "cancelled"
  | "disputed"
  | "resolved"
  | "reviewed"

export type DemoEvent = { id: string; kind: EventKind; name?: string; title?: string; to: RouteKey; ref?: string; at: number }

export type DemoState = {
  v: 1
  posts: StoredPost[]
  /** Changes to sample posts (status, text, price). */
  postPatch: Record<string, Partial<StoredPost>>
  deletedPosts: string[]
  /** Offers that arrived in this browser (demo button), by post id. */
  extraOffers: Record<string, StoredOffer[]>
  /** "postId/offerId" → the member's decision. */
  offerState: Record<string, "chosen" | "declined">
  /** Post id → the booking made from it. */
  postBooking: Record<string, string>
  sent: Record<string, SentOffer>
  bookings: StoredBooking[]
  bookingStatus: Record<string, TaskStatus>
  reviews: Record<string, { rating: number; text: string }>
  events: DemoEvent[]
  /** Everything up to this time counts as read (0 = never marked). */
  readAt: number
  readIds: string[]
}

const KEY = "otw-merchant-demo-v1"

export const emptyState: DemoState = {
  v: 1,
  posts: [],
  postPatch: {},
  deletedPosts: [],
  extraOffers: {},
  offerState: {},
  postBooking: {},
  sent: {},
  bookings: [],
  bookingStatus: {},
  reviews: {},
  events: [],
  readAt: 0,
  readIds: [],
}

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cached: DemoState = emptyState

function load(): DemoState {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(KEY)
  } catch {
    // storage blocked (private mode): the demo still works for this page view
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw
    try {
      cached = raw ? { ...emptyState, ...(JSON.parse(raw) as DemoState) } : emptyState
    } catch {
      cached = emptyState
    }
  }
  return cached
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (e: StorageEvent) => e.key === KEY && listener()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

/** Current demo state. The server and the first client render see the empty state, so the HTML matches. */
export function useDemo(): DemoState {
  return useSyncExternalStore(subscribe, load, () => emptyState)
}

/** True once the browser's saved state is in use (after hydration). Lets pages tell "loading" from "not found". */
export function useDemoReady(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

export function update(fn: (s: DemoState) => DemoState) {
  const next = fn(load())
  const raw = JSON.stringify(next)
  try {
    window.localStorage.setItem(KEY, raw)
  } catch {
    // keep it in memory only
  }
  cachedRaw = raw
  cached = next
  listeners.forEach((l) => l())
}

export function resetDemo() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // nothing saved
  }
  cachedRaw = null
  cached = emptyState
  listeners.forEach((l) => l())
}

export function newId(prefix: string) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

export function withEvent(s: DemoState, e: Omit<DemoEvent, "id" | "at">): DemoState {
  return { ...s, events: [{ ...e, id: newId("e"), at: Date.now() }, ...s.events].slice(0, 100) }
}
