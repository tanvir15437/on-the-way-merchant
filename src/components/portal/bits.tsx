"use client"

import Link from "next/link"
import { ArrowLeft, FlaskConical, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import type { Dictionary } from "@/i18n/dictionaries"
import { resetDemo } from "@/lib/demo-store"
import { cn } from "@/lib/utils"

/** Button looks shared by the booking, post and offer pages (same as the portal's existing pills). */
export const btn = {
  solid: "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 text-16 font-medium whitespace-nowrap text-white transition-opacity hover:opacity-90 disabled:bg-line disabled:text-body",
  outline: "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-line bg-white px-5 text-16 font-medium whitespace-nowrap text-ink transition-colors hover:bg-paper",
  danger: "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-danger/30 bg-white px-5 text-16 font-medium whitespace-nowrap text-danger transition-colors hover:bg-danger-soft",
  small: "h-10 px-4 text-14",
}

/** "{name} paid {amount}" + { name, amount } → filled text. */
export function fill(text: string, vars: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m))
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-tap w-fit items-center gap-2 text-16 font-medium text-body hover:text-ink">
      <ArrowLeft aria-hidden className="size-4" /> {children}
    </Link>
  )
}

/**
 * Dashed card with buttons that act for the other person (accept, pay, mark done…), so a flow can be
 * walked through alone. DEMO only: remove with the store when the API exists.
 */
export function DemoControls({ t, children, className }: { t: Dictionary["portal"]["demoControls"]; children?: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-tile border border-dashed border-line p-5", className)}>
      <h2 className="flex items-center gap-2 font-sans text-16 font-semibold text-ink">
        <FlaskConical aria-hidden className="size-4" /> {t.title}
      </h2>
      <p className="mt-1 text-14 text-body">{t.text}</p>
      {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
      <button
        type="button"
        onClick={() => {
          resetDemo()
          toast(t.resetDone)
        }}
        className="mt-4 inline-flex min-h-tap items-center gap-2 text-14 font-medium text-body underline-offset-4 hover:text-ink hover:underline"
      >
        <RotateCcw aria-hidden className="size-3.5" /> {t.reset}
      </button>
    </section>
  )
}

/** Centered note while the browser's saved demo data loads, or when an id isn't found. */
export function PageNote({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center gap-4 rounded-tile bg-paper px-6 py-16 text-center">
      <p className="text-16 text-body">{children}</p>
      {action}
    </div>
  )
}
