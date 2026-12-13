"use client"

import { useSyncExternalStore } from "react"

/**
 * DEMO session shared by the website and the merchant dashboard. There is no API yet, so "logged in"
 * means this cookie exists. Cookies ignore the port, so on localhost both apps see it; in production set
 * NEXT_PUBLIC_COOKIE_DOMAIN (e.g. ".example.com") so the website and the dashboard subdomain share it.
 * Replace with the real auth session when the backend exists.
 */
export const sessionCookie = "otw_session"

export type Session = { name: string }

const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN
const listeners = new Set<() => void>()

function read(): string {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${sessionCookie}=`))
  return match ? decodeURIComponent(match.slice(sessionCookie.length + 1)) : ""
}

let lastRaw: string | null = null
let lastSession: Session | null = null
function snapshot(): Session | null {
  const raw = read()
  if (raw !== lastRaw) {
    lastRaw = raw
    try {
      lastSession = raw ? (JSON.parse(raw) as Session) : null
    } catch {
      lastSession = null
    }
  }
  return lastSession
}

function write(value: string, maxAge: number) {
  const parts = [`${sessionCookie}=${encodeURIComponent(value)}`, "path=/", `max-age=${maxAge}`, "samesite=lax"]
  if (domain) parts.push(`domain=${domain}`)
  document.cookie = parts.join("; ")
  listeners.forEach((l) => l())
}

export function logIn(session: Session) {
  write(JSON.stringify(session), 60 * 60 * 24 * 30)
}

export function logOut() {
  write("", 0)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener("focus", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("focus", listener)
  }
}

/** The demo session, or null. Null on the server and during hydration, so the HTML always matches. */
export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, snapshot, () => null)
}
