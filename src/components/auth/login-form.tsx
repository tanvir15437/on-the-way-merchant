"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { PillButton } from "@/components/site/kit"
import { logIn, useSession } from "@/lib/session"
import { CodeField, isValidPhone, normalizePhone, PhoneField, type AuthText } from "./fields"

/** Auth page title: display font, smaller than a section title because it sits in a narrow column. */
export const authTitle = "font-display text-32 leading-[1.1] font-semibold tracking-heading text-ink sm:text-40"
/** Full-width pill with the label left and the arrow right. */
export const authSubmit = "w-full justify-between"

/** Where to go after log in: a same-site path from ?next=, else the dashboard. */
export function nextPath(fallback: string) {
  const next = new URLSearchParams(window.location.search).get("next") ?? ""
  return next.startsWith("/") && !next.startsWith("//") ? next : fallback
}

/** Shown on log in and sign up when the browser already has a session. */
export function AlreadyIn({ t, name, dashboardHref }: { t: AuthText; name: string; dashboardHref: string }) {
  return (
    <p className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-card bg-paper px-4 py-3 text-16 text-ink">
      <span>{name}</span>
      <Link href={dashboardHref} className="font-semibold underline underline-offset-4">
        {t.toDashboard}
      </Link>
    </p>
  )
}

/**
 * Phone → 6-digit code → in. DEMO: there is no API yet, so any valid number and any 6 digits log in
 * by setting the demo session (lib/session), then open the dashboard or the ?next= page.
 */
export function LoginForm({ t, registerHref, dashboardHref, demoName }: { t: AuthText; registerHref: string; dashboardHref: string; demoName: string }) {
  const router = useRouter()
  const session = useSession()
  const [step, setStep] = useState<"phone" | "code">("phone")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState<string>()

  function submitPhone(e: React.FormEvent) {
    e.preventDefault()
    if (!isValidPhone(phone)) return setError(t.errors.phone)
    setError(undefined)
    setStep("code")
  }

  function submitCode(e: React.FormEvent) {
    e.preventDefault()
    if (code.length !== 6) return setError(t.errors.code)
    setError(undefined)
    logIn({ name: session?.name ?? demoName })
    toast.success(t.loggedIn)
    router.push(nextPath(dashboardHref))
  }

  return (
    <div>
      {session && <AlreadyIn t={t} name={session.name} dashboardHref={dashboardHref} />}
      <h1 className={authTitle}>{step === "phone" ? t.loginTitle : t.codeTitle}</h1>
      <p className="mt-3 text-18 text-body">
        {step === "phone" ? t.loginSubtitle : t.codeSent.replace("{phone}", normalizePhone(phone))}
      </p>

      {step === "phone" ? (
        <form onSubmit={submitPhone} noValidate className="mt-8 grid gap-6">
          <PhoneField t={t} value={phone} onChange={setPhone} error={error} />
          <PillButton type="submit" className={authSubmit}>
            {t.sendCode}
          </PillButton>
        </form>
      ) : (
        <form onSubmit={submitCode} noValidate className="mt-8 grid gap-6">
          <CodeField t={t} value={code} onChange={setCode} error={error} />
          <PillButton type="submit" className={authSubmit}>
            {t.verify}
          </PillButton>
          <div className="flex justify-between gap-4 text-14">
            <button
              type="button"
              onClick={() => {
                setStep("phone")
                setCode("")
                setError(undefined)
              }}
              className="min-h-tap font-medium text-body hover:text-ink"
            >
              {t.changeNumber}
            </button>
            <button type="button" onClick={() => toast(t.demo)} className="min-h-tap font-semibold text-ink underline underline-offset-4">
              {t.resend}
            </button>
          </div>
        </form>
      )}

      <p className="mt-8 border-t border-line pt-6 text-center text-16 text-body">
        {t.noAccount}{" "}
        <Link href={registerHref} className="font-semibold text-ink underline underline-offset-4">
          {t.createAccount}
        </Link>
      </p>
    </div>
  )
}
