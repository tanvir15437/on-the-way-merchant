"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Fingerprint, Hourglass, ScanFace } from "lucide-react"
import { toast } from "sonner"
import { PillButton } from "@/components/site/kit"
import { navIcons, serviceKeys, type ServiceKey } from "@/components/site/nav-icons"
import { fieldClass } from "@/components/site/form-kit"
import type { Dictionary } from "@/i18n/dictionaries"
import { logIn, useSession } from "@/lib/session"
import { cn } from "@/lib/utils"
import { CodeField, FieldError, isValidPhone, normalizePhone, PhoneField, type AuthText } from "./fields"
import { authSubmit, authTitle, nextPath } from "./login-form"

type Step = 0 | 1 | 2 | 3

/** Splits "I agree to the {terms} and {privacy}." around the two links. */
function AgreeText({ text, terms, privacy }: { text: string; terms: React.ReactNode; privacy: React.ReactNode }) {
  const parts = text.split(/(\{terms\}|\{privacy\})/)
  return (
    <>
      {parts.map((p, i) => (p === "{terms}" ? <span key={i}>{terms}</span> : p === "{privacy}" ? <span key={i}>{privacy}</span> : p))}
    </>
  )
}

/**
 * Details → phone code → interests → next steps (NID + face).
 * UI only until the auth API is connected.
 */
export function RegisterForm({
  t,
  services,
  links,
}: {
  t: AuthText
  services: Dictionary["nav"]["serviceItems"]
  links: { login: string; terms: string; privacy: string; dashboard: string; verification: string }
}) {
  const router = useRouter()
  const session = useSession()
  // already logged in (e.g. a member's "Sign up" link on the website): go on to the dashboard or ?next=
  const [step, setStep] = useState<Step>(0)
  useEffect(() => {
    if (session && step === 0) router.replace(nextPath(links.dashboard))
  }, [session, step, router, links.dashboard])
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [interests, setInterests] = useState<ServiceKey[]>([])
  const [agree, setAgree] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function next(e: React.FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (step === 0) {
      if (!name.trim()) errs.name = t.errors.name
      if (!isValidPhone(phone)) errs.phone = t.errors.phone
      if (!agree) errs.agree = t.errors.agree
    }
    if (step === 1 && code.length !== 6) errs.code = t.errors.code
    setErrors(errs)
    if (Object.keys(errs).length) return
    // DEMO: finishing sign up logs in with the first name given (lib/session).
    if (step === 2) {
      logIn({ name: name.trim() })
      toast.success(t.loggedIn)
    }
    setStep((s) => (s + 1) as Step)
  }

  const total = t.steps.length

  if (step === 3)
    return (
      <div>
        <span className="grid size-12 place-items-center rounded-full bg-paper text-success">
          <Check aria-hidden className="size-6" />
        </span>
        <h1 className={cn(authTitle, "mt-6")}>{t.doneTitle}</h1>
        <p className="mt-3 text-18 text-body">{t.doneDesc}</p>
        <ol className="mt-8 grid gap-2">
          {t.doneSteps.map((s, i) => {
            const Icon = [Fingerprint, ScanFace, Hourglass][i]
            return (
              <li key={s} className="flex items-center gap-3 rounded-card bg-paper p-3 text-16 text-ink">
                <span className="grid size-10 place-items-center rounded-full bg-white ring-1 ring-black/[0.05]">
                  <Icon aria-hidden className="size-4.5" />
                </span>
                {s}
              </li>
            )
          })}
        </ol>
        <PillButton type="button" className={cn(authSubmit, "mt-8")} onClick={() => router.push(links.verification)}>
          {t.startVerification}
        </PillButton>
        <p className="mt-6 text-center">
          {/* from the website's "Post a task": ?next= opens the filled-in post */}
          <Link href={nextPath(links.dashboard)} className="min-h-tap text-16 font-semibold text-ink underline underline-offset-4">
            {nextPath("") ? t.continue : t.toDashboard}
          </Link>
        </p>
      </div>
    )

  return (
    <div>
      {/* progress */}
      <p className="text-14 font-medium text-body">
        {t.stepOf.replace("{n}", String(step + 1)).replace("{total}", String(total))} · {t.steps[step]}
      </p>
      <div aria-hidden className="mt-3 grid grid-cols-3 gap-1.5">
        {t.steps.map((s, i) => (
          <span key={s} className={cn("h-1 rounded-full transition-colors", i <= step ? "bg-ink" : "bg-ink/10")} />
        ))}
      </div>

      <h1 className={cn(authTitle, "mt-8")}>{step === 0 ? t.registerTitle : step === 1 ? t.codeTitle : t.interestsTitle}</h1>
      <p className="mt-3 text-18 text-body">
        {step === 0 ? t.registerSubtitle : step === 1 ? t.codeSent.replace("{phone}", normalizePhone(phone)) : t.interestsHint}
      </p>

      <form onSubmit={next} noValidate className="mt-8 grid gap-6">
        {step === 0 && (
          <>
            <div className="grid gap-2">
              <label htmlFor="first-name" className="text-16 font-medium text-ink">
                {t.firstName}
              </label>
              <input
                id="first-name"
                autoComplete="given-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={!!errors.name || undefined}
                aria-describedby={errors.name ? "name-error" : "name-hint"}
                className={cn(fieldClass, "h-12")}
              />
              {errors.name ? (
                <FieldError id="name-error">{errors.name}</FieldError>
              ) : (
                <p id="name-hint" className="text-14 text-body">
                  {t.firstNameHint}
                </p>
              )}
            </div>
            <PhoneField t={t} value={phone} onChange={setPhone} error={errors.phone} />
            <div className="grid gap-2">
              <label className="flex min-h-tap cursor-pointer items-start gap-3 text-16 text-body">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  aria-invalid={!!errors.agree || undefined}
                  aria-describedby={errors.agree ? "agree-error" : undefined}
                  className="mt-0.5 size-5 shrink-0 accent-ink"
                />
                <span>
                  <AgreeText
                    text={t.agree}
                    terms={<Link href={links.terms} className="font-semibold text-ink underline underline-offset-4">{t.terms}</Link>}
                    privacy={<Link href={links.privacy} className="font-semibold text-ink underline underline-offset-4">{t.privacy}</Link>}
                  />
                </span>
              </label>
              <FieldError id="agree-error">{errors.agree}</FieldError>
            </div>
          </>
        )}

        {step === 1 && <CodeField t={t} value={code} onChange={setCode} error={errors.code} />}

        {step === 2 && (
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="sr-only">{t.interestsTitle}</legend>
            {serviceKeys.map((key) => {
              const Icon = navIcons[key]
              const checked = interests.includes(key)
              return (
                <label
                  key={key}
                  className={cn(
                    "flex min-h-tap cursor-pointer flex-col gap-3 rounded-card border p-4 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ink/20",
                    checked ? "border-ink bg-paper" : "border-line hover:bg-paper",
                  )}
                >
                  <span className="flex items-center justify-between">
                    <span className={cn("grid size-10 place-items-center rounded-full", checked ? "bg-ink text-white" : "bg-paper text-ink")}>
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setInterests((v) => (checked ? v.filter((k) => k !== key) : [...v, key]))}
                      className="size-5 accent-ink"
                    />
                  </span>
                  <span>
                    <span className="block text-16 font-semibold text-ink">{services[key].title}</span>
                    <span className="block text-14 text-body">{services[key].desc}</span>
                  </span>
                </label>
              )
            })}
          </fieldset>
        )}

        <div className="flex gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as Step)}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 text-16 font-medium text-ink transition-colors hover:bg-paper"
            >
              {t.back}
            </button>
          )}
          <PillButton type="submit" className={cn(authSubmit, "flex-1")}>
            {step === 0 ? t.continue : step === 1 ? t.verifyPhone : t.finish}
          </PillButton>
        </div>
      </form>

      <p className="mt-8 border-t border-line pt-6 text-center text-16 text-body">
        {t.haveAccount}{" "}
        <Link href={links.login} className="font-semibold text-ink underline underline-offset-4">
          {t.login}
        </Link>
      </p>
    </div>
  )
}
