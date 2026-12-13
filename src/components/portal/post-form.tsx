"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Info } from "lucide-react"
import { toast } from "sonner"
import { MoneyBreakdown } from "@/components/shared/money-breakdown"
import { navIcons, serviceKeys, type ServiceKey } from "@/components/site/nav-icons"
import { describe, Field, fieldClass } from "@/components/site/form-kit"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { newId, update, useDemo, useDemoReady, withEvent, type StoredPost } from "@/lib/demo-store"
import { patchPost, posterRole, postsView, type PostView } from "@/lib/market"
import { previewBreakdown } from "@/lib/money"
import { cn } from "@/lib/utils"
import { BackLink, btn, PageNote } from "./bits"

type P = Dictionary["portal"]
type F = P["postForm"]
type Values = { service: ServiceKey; title: string; details: string; where: string; when: string; price: string }

const MIN_PRICE = 50
const toLatin = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))

/**
 * New post, edit (?edit=id), post again (?again=id), or a task carried over from the website's
 * "Post a task" form (?from=web&title=…&details=…&where=…&when=…&price=…). Publishing puts it live in
 * My posts; a draft stays private. DEMO: saved in this browser.
 */
export function PostForm({ t, locale, links }: { t: P; locale: Locale; links: { myPosts: string } }) {
  const params = useSearchParams()
  const s = useDemo()
  const ready = useDemoReady()
  const editId = params.get("edit")
  const againId = params.get("again")
  const fromWeb = params.get("from") === "web"
  const source = useMemo(() => {
    const id = editId ?? againId
    return id ? postsView(t.myPosts.posts, s, t.postForm.units, locale).find((p) => p.id === id) : undefined
  }, [editId, againId, t, s, locale])

  if (!ready) return <PageNote>{t.post.loading}</PageNote>

  const service = (params.get("service") ?? "tasks") as ServiceKey
  const initial: Values = source
    ? { service: source.service, title: source.title, details: source.details, where: source.where, when: againId ? "" : source.when, price: String(source.price) }
    : {
        service: serviceKeys.includes(service) ? service : "tasks",
        title: params.get("title") ?? "",
        details: params.get("details") ?? "",
        where: params.get("where") ?? "",
        when: params.get("when") ?? "",
        price: params.get("price") ?? "",
      }

  return (
    <Form
      key={source?.id ?? "new"}
      t={t}
      f={t.postForm}
      locale={locale}
      links={links}
      initial={initial}
      editing={editId && source ? source : undefined}
      fromWeb={fromWeb}
    />
  )
}

function Form({
  t,
  f,
  locale,
  links,
  initial,
  editing,
  fromWeb,
}: {
  t: P
  f: F
  locale: Locale
  links: { myPosts: string }
  initial: Values
  editing?: PostView
  fromWeb: boolean
}) {
  const router = useRouter()
  const [v, setV] = useState<Values>(initial)
  const [errors, setErrors] = useState<Partial<Record<keyof Values, string>>>({})
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((x) => ({ ...x, [k]: e.target.value }))
  const amount = Number(toLatin(v.price))
  const money = amount >= MIN_PRICE ? previewBreakdown(Math.round(amount * 100)) : null
  const pays = posterRole(v.service) === "requested"
  const unit = (f.units as Record<string, string>)[v.service]

  function submit(status: "live" | "draft") {
    const errs: typeof errors = {}
    if (!v.title.trim()) errs.title = f.errors.title
    if (!v.where.trim()) errs.where = f.errors.where
    if (!(amount >= MIN_PRICE)) errs.price = f.errors.price
    setErrors(errs)
    const first = Object.keys(errs)[0]
    if (first) return document.getElementById(`post-${first}`)?.focus()

    const fields = { service: v.service, title: v.title.trim(), details: v.details.trim(), where: v.where.trim(), when: v.when.trim(), price: amount }
    if (editing) {
      patchPost(editing, fields)
      toast.success(t.post.toast.saved)
      return router.push(`${links.myPosts}/${editing.id}`)
    }
    const post: StoredPost = { id: newId("p"), ...fields, status, createdAt: Date.now() }
    update((s) => withEvent({ ...s, posts: [post, ...s.posts] }, { kind: status === "live" ? "posted" : "draft", title: post.title, to: "myPosts", ref: post.id }))
    toast.success(status === "live" ? t.post.toast.published : t.post.toast.draft)
    router.push(`${links.myPosts}/${post.id}`)
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <BackLink href={editing ? `${links.myPosts}/${editing.id}` : links.myPosts}>{t.post.back}</BackLink>
      <div>
        <h1 className="font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{editing ? f.editTitle : f.newTitle}</h1>
        <p className="mt-2 max-w-2xl text-16 text-body">{f.subtitle}</p>
        {fromWeb && (
          <p className="mt-3 flex items-center gap-2 rounded-card bg-primary-soft px-4 py-3 text-16 text-primary">
            <Info aria-hidden className="size-4 shrink-0" /> {f.fromWebsite}
          </p>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit(editing ? editing.status === "draft" ? "draft" : "live" : "live")
          }}
          className="grid gap-6 rounded-tile border border-line p-5 sm:grid-cols-2 sm:p-6"
        >
          <fieldset className="sm:col-span-2" disabled={!!editing}>
            <legend className="text-16 font-medium text-ink">{f.service}</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {serviceKeys.map((key) => {
                const Icon = navIcons[key]
                return (
                  <label
                    key={key}
                    className="flex cursor-pointer items-start gap-3 rounded-card border border-line p-4 transition-colors hover:bg-paper has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-focus-visible:ring-3 has-focus-visible:ring-ink/20 has-disabled:cursor-default"
                  >
                    <input type="radio" name="service" value={key} checked={v.service === key} onChange={() => setV((x) => ({ ...x, service: key }))} className="sr-only" />
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper text-ink">
                      <Icon aria-hidden className="size-4.5" />
                    </span>
                    <span>
                      <span className="block text-16 font-semibold text-ink">{f.services[key].title}</span>
                      <span className="block text-14 text-body">{f.services[key].desc}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <Field id="post-title" label={f.title} error={errors.title} className="sm:col-span-2">
            <input value={v.title} onChange={set("title")} placeholder={f.titlePlaceholder[v.service]} className={cn(fieldClass, "h-12")} {...describe("post-title", errors.title)} />
          </Field>

          <Field id="post-details" label={f.details} className="sm:col-span-2">
            <textarea value={v.details} onChange={set("details")} rows={4} placeholder={f.detailsPlaceholder} className={cn(fieldClass, "min-h-28 py-3")} {...describe("post-details")} />
          </Field>

          <Field id="post-where" label={f.where} error={errors.where}>
            <input value={v.where} onChange={set("where")} placeholder={f.wherePlaceholder[v.service]} className={cn(fieldClass, "h-12")} {...describe("post-where", errors.where)} />
          </Field>

          <Field id="post-when" label={f.when}>
            <input value={v.when} onChange={set("when")} placeholder={f.whenPlaceholder} className={cn(fieldClass, "h-12")} {...describe("post-when")} />
          </Field>

          <Field id="post-price" label={unit ? `${f.price} · ${unit}` : f.price} hint={f.priceHint} error={errors.price} className="sm:col-span-2">
            <input
              inputMode="numeric"
              value={v.price}
              onChange={(e) => setV((x) => ({ ...x, price: e.target.value.replace(/[^\d০-৯]/g, "") }))}
              placeholder="400"
              className={cn(fieldClass, "h-12 tabular-nums")}
              {...describe("post-price", errors.price, f.priceHint)}
            />
          </Field>

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <button type="submit" className={btn.solid}>
              {editing ? f.save : f.publish}
            </button>
            {!editing && (
              <button type="button" className={btn.outline} onClick={() => submit("draft")}>
                {f.draft}
              </button>
            )}
            <Link href={editing ? `${links.myPosts}/${editing.id}` : links.myPosts} className={cn(btn.outline, "border-transparent")}>
              {f.cancel}
            </Link>
          </div>
        </form>

        <aside className="grid content-start gap-3 xl:sticky xl:top-6 xl:self-start" aria-live="polite">
          <p className="text-14 font-medium text-body">{pays ? f.previewPay : f.previewGet}</p>
          {money ? (
            <MoneyBreakdown
              locale={locale}
              lines={
                pays
                  ? [
                      { label: t.booking.pay.price, poisha: money.price },
                      { label: t.booking.pay.fee, poisha: money.clientFee },
                    ]
                  : [
                      { label: t.booking.payout.price, poisha: money.price },
                      { label: t.booking.payout.fee, poisha: -money.workerFee },
                    ]
              }
              total={pays ? { label: t.booking.pay.total, poisha: money.clientPays } : { label: t.booking.payout.total, poisha: money.workerGets }}
              note={pays ? t.booking.pay.note : undefined}
            />
          ) : (
            <p className="rounded-card bg-paper px-4 py-6 text-14 text-body">{f.errors.price}</p>
          )}
        </aside>
      </div>
    </div>
  )
}
