"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Check, Eye, EyeOff, KeyRound, MessageCircle, Star } from "lucide-react"
import { toast } from "sonner"
import { AvatarPhoto } from "@/components/shared/avatar-photo"
import { MoneyBreakdown } from "@/components/shared/money-breakdown"
import { TaskStatusBadge, type TaskStatus } from "@/components/shared/status-badge"
import { navIcons } from "@/components/site/nav-icons"
import { fieldClass } from "@/components/site/form-kit"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { useDemo, useDemoReady } from "@/lib/demo-store"
import { bookingsView, flowSteps, releaseCode, saveReview, setBookingStatus, type BookingView } from "@/lib/market"
import { formatNumber, formatTaka, previewBreakdown } from "@/lib/money"
import { cn } from "@/lib/utils"
import { BackLink, btn, DemoControls, fill, PageNote } from "./bits"

type P = Dictionary["portal"]
type BT = P["booking"]
type Links = { bookings: string; messages: string; wallet: string; forYou: string; myPosts: string }
type Panel = null | "pay" | "cancel" | "report"

/**
 * One booking, from either side. The member asked for it ("requested": pays, holds the code, confirms)
 * or is doing it ("doing": accepts, starts, enters the code to get paid). "What happens now" says the
 * next step and offers only the actions that fit the status; the steps below show how far it got.
 */
export function BookingDetail({
  t,
  statusLabels,
  services,
  locale,
  links,
}: {
  t: P
  statusLabels: Dictionary["status"]["task"]
  services: Dictionary["nav"]["serviceItems"]
  locale: Locale
  links: Links
}) {
  const params = useParams<{ id: string }>()
  const id = decodeURIComponent(params.id)
  const s = useDemo()
  const ready = useDemoReady()
  const b = useMemo(() => bookingsView(t.bookings.rows, s).find((x) => x.id === id), [t.bookings.rows, s, id])

  if (!b)
    return (
      <div className="grid gap-6">
        <BackLink href={links.bookings}>{t.booking.back}</BackLink>
        <PageNote action={ready ? <Link href={links.bookings} className={btn.solid}>{t.booking.back}</Link> : undefined}>
          {ready ? t.booking.notFound : t.booking.loading}
        </PageNote>
      </div>
    )

  return <Booking key={b.id} b={b} t={t} statusLabels={statusLabels} services={services} locale={locale} links={links} review={s.reviews[b.id]} />
}

function Booking({
  b,
  t,
  statusLabels,
  services,
  locale,
  links,
  review,
}: {
  b: BookingView
  t: P
  statusLabels: Dictionary["status"]["task"]
  services: Dictionary["nav"]["serviceItems"]
  locale: Locale
  links: Links
  review?: { rating: number; text: string }
}) {
  const bt = t.booking
  const [panel, setPanel] = useState<Panel>(null)
  const money = previewBreakdown(b.amount * 100)
  const taka = (p: number) => formatTaka(p, locale)
  const vars = { name: b.name, amount: taka(money.workerGets) }
  const now = bt.now[b.role][b.status as keyof BT["now"]["requested"]]
  const mine = b.role === "requested"
  const Icon = navIcons[b.service]

  const move = (status: TaskStatus, byMe: boolean, message?: string) => {
    setBookingStatus(b, status, byMe)
    setPanel(null)
    if (message) toast.success(message)
  }

  const message = (
    <Link href={links.messages} className={btn.outline}>
      <MessageCircle aria-hidden className="size-4" /> {fill(bt.actions.message, vars)}
    </Link>
  )

  // Main actions for this side and status. Panels (pay, cancel, report) open below the buttons.
  let actions: React.ReactNode = message
  if (mine) {
    if (b.status === "open") actions = (<>{message}<button type="button" className={btn.danger} onClick={() => setPanel("cancel")}>{bt.actions.cancelRequest}</button></>)
    if (b.status === "assigned")
      actions = (
        <>
          <button type="button" className={btn.solid} onClick={() => setPanel("pay")}>{fill(bt.actions.pay, { amount: taka(money.clientPays) })}</button>
          {message}
          <button type="button" className={btn.danger} onClick={() => setPanel("cancel")}>{bt.actions.cancel}</button>
        </>
      )
    if (b.status === "funded") actions = (<>{message}<button type="button" className={btn.danger} onClick={() => setPanel("cancel")}>{bt.actions.cancel}</button></>)
    if (b.status === "in_progress") actions = (<>{message}<button type="button" className={btn.danger} onClick={() => setPanel("report")}>{bt.actions.report}</button></>)
    if (b.status === "awaiting_confirmation")
      actions = (
        <>
          <button type="button" className={btn.solid} onClick={() => move("completed", true, bt.toast.completed)}>{fill(bt.actions.confirm, vars)}</button>
          <button type="button" className={btn.danger} onClick={() => setPanel("report")}>{bt.actions.report}</button>
        </>
      )
  } else {
    if (b.status === "open")
      actions = (
        <>
          <button type="button" className={btn.solid} onClick={() => move("assigned", true, fill(bt.toast.accepted, vars))}>{bt.actions.accept}</button>
          <button type="button" className={btn.outline} onClick={() => move("cancelled", true, bt.toast.declined)}>{bt.actions.decline}</button>
          {message}
        </>
      )
    if (b.status === "assigned") actions = (<>{message}<button type="button" className={btn.danger} onClick={() => setPanel("cancel")}>{bt.actions.withdraw}</button></>)
    if (b.status === "funded")
      actions = (
        <>
          <button type="button" className={btn.solid} onClick={() => move("in_progress", true, fill(bt.toast.started, vars))}>{bt.actions.start}</button>
          {message}
          <button type="button" className={btn.danger} onClick={() => setPanel("cancel")}>{bt.actions.cancel}</button>
        </>
      )
    if (b.status === "in_progress")
      actions = (
        <>
          <button type="button" className={btn.outline} onClick={() => move("awaiting_confirmation", true, fill(bt.toast.markedDone, vars))}>{bt.actions.markDone}</button>
          {message}
          <button type="button" className={btn.danger} onClick={() => setPanel("report")}>{bt.actions.report}</button>
        </>
      )
    if (b.status === "awaiting_confirmation") actions = (<>{message}<button type="button" className={btn.danger} onClick={() => setPanel("report")}>{bt.actions.report}</button></>)
    if (b.status === "completed") actions = (<><Link href={links.wallet} className={btn.solid}>{bt.actions.wallet}</Link>{message}</>)
    if (b.status === "cancelled") actions = (<><Link href={links.forYou} className={btn.solid}>{bt.actions.findMore}</Link>{message}</>)
  }

  // What the other person would do next, for the demo buttons.
  const demo: { label: string; to: TaskStatus }[] = []
  if (mine && b.status === "open") demo.push({ label: bt.demo.accept, to: "assigned" })
  if (mine && b.status === "funded") demo.push({ label: bt.demo.start, to: "in_progress" })
  if (mine && b.status === "in_progress") demo.push({ label: bt.demo.done, to: "awaiting_confirmation" })
  if (!mine && b.status === "assigned") demo.push({ label: bt.demo.pay, to: "funded" })
  if (!mine && b.status === "awaiting_confirmation") demo.push({ label: bt.demo.confirm, to: "completed" })
  if (b.status === "disputed") demo.push({ label: bt.demo.resolve, to: "resolved" })

  return (
    <div className="grid grid-cols-1 gap-6">
      <BackLink href={links.bookings}>{bt.back}</BackLink>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-14 font-medium text-body">
            <span className="grid size-8 place-items-center rounded-full bg-paper text-ink">
              <Icon aria-hidden className="size-4" />
            </span>
            {services[b.service].title} · {fill(bt.ref, { id: b.id.slice(-6).toUpperCase() })}
          </p>
          <h1 className="mt-3 font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{b.title}</h1>
          <p className="mt-3 flex items-center gap-2 text-16 text-ink">
            <AvatarPhoto who={b.who} size={28} />
            {fill(mine ? bt.roleRequested : bt.roleDoing, vars)}
          </p>
        </div>
        <TaskStatusBadge status={b.status} label={statusLabels[b.status]} />
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-6">
          {/* what happens now */}
          <section aria-labelledby="now-title" className="rounded-tile border border-ink/15 bg-paper p-5 sm:p-6">
            <p className="text-14 font-medium text-body">{bt.stepNow}</p>
            <h2 id="now-title" className="mt-1 font-sans text-24 leading-tight font-semibold text-ink">
              {fill(now.title, vars)}
            </h2>
            <p className="mt-2 max-w-2xl text-16 text-body">{fill(now.text, vars)}</p>

            {mine && ["funded", "in_progress", "awaiting_confirmation"].includes(b.status) && <CodeBox bt={bt} code={releaseCode(b.id)} name={b.name} />}
            {!mine && ["in_progress", "awaiting_confirmation"].includes(b.status) && (
              <CodeEntry bt={bt} expected={releaseCode(b.id)} name={b.name} onDone={() => move("completed", true, bt.toast.completed)} />
            )}

            <div className="mt-5 flex flex-wrap gap-2">{actions}</div>

            {panel === "pay" && <PayPanel bt={bt} b={b} locale={locale} onPay={() => move("funded", true, fill(bt.toast.paid, { amount: taka(money.clientPays) }))} onClose={() => setPanel(null)} />}
            {panel === "cancel" && <CancelPanel bt={bt} b={b} locale={locale} onConfirm={() => move("cancelled", true, bt.toast.cancelled)} onClose={() => setPanel(null)} />}
            {panel === "report" && <ReportPanel bt={bt} onSend={() => move("disputed", true, bt.toast.reported)} onClose={() => setPanel(null)} />}

            {b.status === "completed" && <Review bt={bt} b={b} locale={locale} review={review} />}
          </section>

          <Progress bt={bt} status={b.status} statusLabels={statusLabels} />
        </div>

        <aside className="grid min-w-0 content-start gap-6">
          <section className="rounded-tile border border-line p-5 sm:p-6">
            <dl className="grid gap-3 text-16">
              {(
                [
                  [bt.facts.service, services[b.service].title],
                  [bt.facts.where, b.where],
                  [bt.facts.when, b.when],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-body">{k}</dt>
                  <dd className="text-right font-medium text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <MoneyBreakdown
              className="mt-5"
              locale={locale}
              lines={mine ? [{ label: bt.pay.price, poisha: money.price }, { label: bt.pay.fee, poisha: money.clientFee }] : [{ label: bt.payout.price, poisha: money.price }, { label: bt.payout.fee, poisha: -money.workerFee }]}
              total={mine ? { label: bt.pay.total, poisha: money.clientPays } : { label: bt.payout.total, poisha: money.workerGets }}
            />
            {b.postId && (
              <Link href={`${links.myPosts}/${b.postId}`} className="mt-4 inline-flex min-h-tap items-center text-14 font-semibold text-ink underline underline-offset-4">
                {bt.actions.post}
              </Link>
            )}
          </section>

          <section className="flex items-center gap-3 rounded-tile border border-line p-5">
            <AvatarPhoto who={b.who} size={48} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-16 font-semibold text-ink">{b.name}</p>
              {b.phone && <p className="text-14 text-body tabular-nums">{b.phone}</p>}
            </div>
            <Link href={links.messages} aria-label={fill(bt.actions.message, vars)} className="grid size-11 place-items-center rounded-full border border-line text-ink hover:bg-paper">
              <MessageCircle aria-hidden className="size-4.5" />
            </Link>
          </section>

          <DemoControls t={t.demoControls}>
            {demo.map((d) => (
              <button key={d.to} type="button" className={cn(btn.outline, btn.small)} onClick={() => move(d.to, false)}>
                {fill(d.label, vars)}
              </button>
            ))}
          </DemoControls>
        </aside>
      </div>
    </div>
  )
}

/** The requester's 6-digit code, hidden until asked for. */
function CodeBox({ bt, code, name }: { bt: BT; code: string; name: string }) {
  const [show, setShow] = useState(false)
  return (
    <div className="mt-5 grid gap-3 rounded-card bg-white p-4 ring-1 ring-black/[0.05] sm:flex sm:items-center sm:gap-4">
      <span className="hidden size-11 shrink-0 place-items-center rounded-full bg-primary-soft text-primary sm:grid">
        <KeyRound aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 sm:flex-1">
        <p className="text-14 font-medium text-body">{bt.code.title}</p>
        <p className="font-display text-32 leading-none font-semibold tracking-[0.2em] text-ink tabular-nums" aria-live="polite">
          {show ? `${code.slice(0, 3)} ${code.slice(3)}` : "••• •••"}
        </p>
        <p className="mt-1 text-14 text-body">{fill(bt.code.hint, { name })}</p>
      </div>
      <button type="button" onClick={() => setShow((v) => !v)} className={cn(btn.outline, btn.small, "w-fit")}>
        {show ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
        {show ? bt.code.hide : bt.code.show}
      </button>
    </div>
  )
}

/** The worker types the requester's code to release the payment. */
function CodeEntry({ bt, expected, name, onDone }: { bt: BT; expected: string; name: string; onDone: () => void }) {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (code.length !== 6) return setError(bt.code.short)
        if (code !== expected) {
          // clear it, so the next try starts from the first box
          setCode("")
          return setError(fill(bt.code.wrong, { name }))
        }
        onDone()
      }}
      className="mt-5 grid gap-3 rounded-card bg-white p-4 ring-1 ring-black/[0.05]"
    >
      <label htmlFor="release-code" className="text-16 font-semibold text-ink">
        {fill(bt.code.enterTitle, { name })}
      </label>
      <p className="-mt-2 text-14 text-body">{fill(bt.code.enterHint, { name })}</p>
      <div className="flex flex-wrap items-center gap-3">
        <InputOTP
          id="release-code"
          maxLength={6}
          value={code}
          onChange={(v) => {
            setCode(v)
            if (v) setError("")
          }}
          aria-invalid={!!error}
          aria-describedby={error ? "release-code-error" : undefined}
        >
          <InputOTPGroup>
            {Array.from({ length: 6 }, (_, i) => (
              <InputOTPSlot key={i} index={i} className="size-11 text-18" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <button type="submit" className={btn.solid}>
          {bt.code.submit}
        </button>
      </div>
      {error && (
        <p id="release-code-error" role="alert" className="text-14 text-danger">
          {error}
        </p>
      )}
      <p className="text-14 text-body">{fill(bt.code.demo, { code: expected })}</p>
    </form>
  )
}

function PanelBox({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 grid gap-4 rounded-card bg-white p-4 ring-1 ring-black/[0.05] sm:p-5">
      <h3 className="font-sans text-18 font-semibold text-ink">{title}</h3>
      {children}
    </div>
  )
}

function PayPanel({ bt, b, locale, onPay, onClose }: { bt: BT; b: BookingView; locale: Locale; onPay: () => void; onClose: () => void }) {
  const [method, setMethod] = useState<keyof BT["pay"]["methods"]>("bkash")
  const money = previewBreakdown(b.amount * 100)
  return (
    <PanelBox title={bt.pay.title}>
      <fieldset>
        <legend className="text-14 font-medium text-body">{bt.pay.method}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(Object.keys(bt.pay.methods) as (keyof BT["pay"]["methods"])[]).map((m) => (
            <label
              key={m}
              className="inline-flex min-h-tap cursor-pointer items-center rounded-full border border-line px-4 text-14 font-medium text-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ink/20"
            >
              <input type="radio" name="pay-method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
              {bt.pay.methods[m]}
            </label>
          ))}
        </div>
      </fieldset>
      <MoneyBreakdown
        locale={locale}
        lines={[
          { label: bt.pay.price, poisha: money.price },
          { label: bt.pay.fee, poisha: money.clientFee },
        ]}
        total={{ label: bt.pay.total, poisha: money.clientPays }}
        note={bt.pay.note}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn.solid} onClick={onPay}>
          {fill(bt.actions.pay, { amount: formatTaka(money.clientPays, locale) })}
        </button>
        <button type="button" className={btn.outline} onClick={onClose}>
          {bt.actions.keep}
        </button>
      </div>
    </PanelBox>
  )
}

function CancelPanel({ bt, b, locale, onConfirm, onClose }: { bt: BT; b: BookingView; locale: Locale; onConfirm: () => void; onClose: () => void }) {
  const money = previewBreakdown(b.amount * 100)
  const paid = b.role === "requested" && b.status === "funded"
  return (
    <PanelBox title={bt.cancel.title}>
      <p className="text-16 text-ink">{paid ? fill(bt.cancel.refund, { amount: formatTaka(money.clientPays, locale) }) : bt.cancel.noRefund}</p>
      {b.status !== "open" && <p className="text-14 text-body">{bt.cancel.rating}</p>}
      <div className="grid gap-2">
        <label htmlFor="cancel-reason" className="text-14 font-medium text-ink">
          {bt.cancel.reason}
        </label>
        <textarea id="cancel-reason" rows={2} placeholder={bt.cancel.reasonPlaceholder} className={cn(fieldClass, "py-3")} />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn.danger} onClick={onConfirm}>
          {bt.actions.confirmCancel}
        </button>
        <button type="button" className={btn.outline} onClick={onClose}>
          {bt.actions.keep}
        </button>
      </div>
    </PanelBox>
  )
}

function ReportPanel({ bt, onSend, onClose }: { bt: BT; onSend: () => void; onClose: () => void }) {
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  return (
    <PanelBox title={bt.report.title}>
      <p className="text-14 text-body">{bt.report.text}</p>
      <textarea
        aria-label={bt.report.title}
        rows={3}
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setError("")
        }}
        placeholder={bt.report.placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? "report-error" : undefined}
        className={cn(fieldClass, "py-3")}
      />
      {error && (
        <p id="report-error" role="alert" className="text-14 text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn.danger} onClick={() => (text.trim() ? onSend() : setError(bt.report.error))}>
          {bt.report.send}
        </button>
        <button type="button" className={btn.outline} onClick={onClose}>
          {bt.actions.keep}
        </button>
      </div>
    </PanelBox>
  )
}

function Stars({ value, label }: { value: number; label: string }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn("size-5", n <= value ? "fill-warning text-warning" : "text-line")} />
      ))}
    </span>
  )
}

function Review({ bt, b, locale, review }: { bt: BT; b: BookingView; locale: Locale; review?: { rating: number; text: string } }) {
  const [rating, setRating] = useState(0)
  const [text, setText] = useState("")
  const [error, setError] = useState("")
  const starLabel = (n: number) => fill(bt.review.star, { n: formatNumber(n, locale) })

  if (review)
    return (
      <div className="mt-5 grid gap-2 rounded-card bg-white p-4 ring-1 ring-black/[0.05]">
        <p className="text-14 font-medium text-body">{bt.review.yours}</p>
        <Stars value={review.rating} label={starLabel(review.rating)} />
        {review.text && <p className="text-16 text-ink">{review.text}</p>}
      </div>
    )

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (!rating) return setError(bt.review.pick)
        saveReview(b, rating, text.trim())
        toast.success(bt.toast.reviewed)
      }}
      className="mt-5 grid gap-3 rounded-card bg-white p-4 ring-1 ring-black/[0.05] sm:p-5"
    >
      <fieldset>
        <legend className="font-sans text-18 font-semibold text-ink">{fill(bt.review.title, { name: b.name })}</legend>
        <div className="mt-2 flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-11 cursor-pointer place-items-center rounded-full has-focus-visible:ring-3 has-focus-visible:ring-ink/20">
              <input
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => {
                  setRating(n)
                  setError("")
                }}
                className="sr-only"
              />
              <span className="sr-only">{starLabel(n)}</span>
              <Star aria-hidden className={cn("size-7", n <= rating ? "fill-warning text-warning" : "text-line")} />
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="text-14 text-danger">
          {error}
        </p>
      )}
      <textarea aria-label={bt.review.placeholder} rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={bt.review.placeholder} className={cn(fieldClass, "py-3")} />
      <button type="submit" className={cn(btn.solid, "w-fit")}>
        {bt.review.send}
      </button>
    </form>
  )
}

/** The normal steps with done / now / later; a cancelled, disputed or resolved booking ends with that status. */
function Progress({ bt, status, statusLabels }: { bt: BT; status: TaskStatus; statusLabels: Dictionary["status"]["task"] }) {
  const off = status === "cancelled" || status === "disputed" || status === "resolved"
  // a dispute happens during or after the work; a cancelled booking shows no step as done
  const reached = status === "cancelled" ? -1 : off ? flowSteps.indexOf("in_progress") : flowSteps.indexOf(status)
  return (
    <section aria-labelledby="progress-title" className="rounded-tile border border-line p-5 sm:p-6">
      <h2 id="progress-title" className="font-sans text-20 font-semibold text-ink">
        {bt.progress}
      </h2>
      <ol className="mt-5 grid gap-0">
        {flowSteps.map((step, i) => {
          const done = i < reached || (i === reached && (step === "completed" || off))
          const current = !off && i === reached && step !== "completed"
          return (
            <li key={step} className="relative flex gap-3 pb-5 last:pb-0">
              {i < flowSteps.length - 1 && <span aria-hidden className={cn("absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5", done ? "bg-ink" : "bg-line")} />}
              <span
                className={cn(
                  "relative grid size-8 shrink-0 place-items-center rounded-full text-14 font-semibold",
                  done ? "bg-ink text-white" : current ? "bg-primary-soft text-primary ring-2 ring-primary" : "bg-paper text-body",
                )}
              >
                {done ? <Check aria-hidden className="size-4" /> : i + 1}
              </span>
              <span className={cn("pt-1 text-16", done || current ? "font-medium text-ink" : "text-body")}>
                {bt.steps[step as keyof BT["steps"]]}
                {current && <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-12 font-semibold text-primary">{bt.stepNow}</span>}
              </span>
            </li>
          )
        })}
      </ol>
      {off && (
        <div className="mt-5 border-t border-line pt-5">
          <TaskStatusBadge status={status} label={statusLabels[status]} />
        </div>
      )}
    </section>
  )
}
