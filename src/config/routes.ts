import type { Locale } from "@/i18n/config"

/**
 * On The Way is two apps: the public website and the merchant dashboard
 * (log in, sign up and every logged-in page). This repo builds one of them;
 * a link to a page of the other app gets that app's address in front.
 * Set the addresses in .env.local (see .env.example).
 */
export const APP: "website" | "merchant" = "merchant"

const appUrl = {
  website: (process.env.NEXT_PUBLIC_WEBSITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  merchant: (process.env.NEXT_PUBLIC_MERCHANT_URL ?? "http://localhost:3001").replace(/\/$/, ""),
}

// Every path in both apps, without the locale prefix. Pages that are not
// built yet still get a path here so links stay in one place.
export const routes = {
  home: "/",
  howItWorks: "/how-it-works",
  services: "/services",
  send: "/services/send",
  ride: "/services/ride",
  tasks: "/services/tasks",
  flat: "/services/flat-visit",
  find: "/find",
  workers: "/find#workers",
  trips: "/find#trips",
  safety: "/safety",
  bannedItems: "/safety#banned-items",
  fees: "/fees",
  faq: "/faq",
  about: "/about",
  contact: "/contact",
  becomeWorker: "/become-a-worker",
  becomeTraveller: "/become-a-traveller",
  login: "/login",
  register: "/register",
  newTask: "/tasks/new",
  terms: "/terms",
  privacy: "/privacy",
  receive: "/how-it-works#receiving",
  // Merchant dashboard (see merchantRoutes)
  dashboard: "/dashboard",
  forYou: "/for-you",
  preferences: "/preferences",
  messages: "/messages",
  bookings: "/bookings",
  myPosts: "/my-posts",
  newPost: "/my-posts/new",
  myOffers: "/my-offers",
  notifications: "/notifications",
  wallet: "/wallet",
  earnings: "/earnings",
  verification: "/verification",
  profile: "/profile",
  settings: "/settings",
  // Popular shortcuts (placeholder slugs until categories come from the API)
  catFan: "/categories/fan-repair",
  catBazar: "/categories/bazar",
  catFlat: "/categories/flat-visit",
  routeDhakaBarishal: "/find?from=dhaka&to=barishal#trips",
} as const

export type RouteKey = keyof typeof routes

/** Pages served by the merchant dashboard; every other route is on the website. */
const merchantRoutes: ReadonlySet<RouteKey> = new Set<RouteKey>([
  "login",
  "register",
  "dashboard",
  "forYou",
  "preferences",
  "messages",
  "bookings",
  "myPosts",
  "newPost",
  "myOffers",
  "notifications",
  "wallet",
  "earnings",
  "verification",
  "profile",
  "settings",
])

/**
 * "/fees" + "en" → "/en/fees" when the page is in this app,
 * otherwise the other app's full address, e.g. "https://merchant.example.com/en/login".
 */
export function href(locale: Locale, key: RouteKey): string {
  const path = routes[key]
  const local = path === "/" ? `/${locale}` : `/${locale}${path}`
  const owner = merchantRoutes.has(key) ? "merchant" : "website"
  return owner === APP ? local : `${appUrl[owner]}${local}`
}

/** A page under a list route: hrefTo("en", "bookings", "b3") → "/en/bookings/b3". */
export function hrefTo(locale: Locale, key: RouteKey, id: string): string {
  return `${href(locale, key)}/${encodeURIComponent(id)}`
}
