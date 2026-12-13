"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowUp, ImagePlus, Search, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { AvatarPhoto, type DummyPerson } from "@/components/shared/avatar-photo"
import { TaskStatusBadge, type TaskStatus } from "@/components/shared/status-badge"
import { navIcons, type ServiceKey } from "@/components/site/nav-icons"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { formatNumber, formatTaka } from "@/lib/money"
import { useDemo } from "@/lib/demo-store"
import { cn } from "@/lib/utils"

type M = Dictionary["portal"]["messages"]
type Thread = M["threads"][number]
type Message = { from: string; text: string; at: string; day?: string }

// DUMMY faces, by thread position (same people as the bookings list).
const people: DummyPerson[] = ["man3", "woman1", "woman2", "man2", "woman2", "man1"]

function lastOf(thread: Thread) {
  return thread.messages[thread.messages.length - 1] as Message
}

/**
 * Two-pane inbox: conversations on the left, the open chat on the right (from 1024px). On phones the list
 * comes first and a chat opens over it, with a back button. Sending only adds the message on this page
 * until the API exists.
 */
export function MessagesView({
  t,
  services,
  statusLabels,
  bookingsHref,
  locale,
}: {
  t: M
  services: Dictionary["nav"]["serviceItems"]
  statusLabels: Dictionary["status"]["task"]
  bookingsHref: string
  locale: Locale
}) {
  const [threads, setThreads] = useState(() => t.threads.map((th) => ({ ...th, messages: th.messages as Message[] })))
  const [active, setActive] = useState(0)
  const [showThread, setShowThread] = useState(false)
  const [filter, setFilter] = useState<"all" | "unread">("all")
  const [query, setQuery] = useState("")
  const [draft, setDraft] = useState("")
  const demo = useDemo()
  // the booking's status as changed in this browser (pay, start, done…), else the sample one
  const liveStatus = (th: { bookingId: string; status: string }) => (demo.bookingStatus[th.bookingId] ?? th.status) as TaskStatus
  const logRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return threads
      .map((th, i) => ({ th, i }))
      .filter(({ th }) => (filter === "all" || th.unread > 0) && (!q || [th.name, th.context, ...th.messages.map((m) => m.text)].some((v) => v.toLowerCase().includes(q))))
  }, [threads, filter, query])

  const thread = threads[active]
  const Icon = navIcons[thread.service as ServiceKey]
  const unreadTotal = threads.reduce((n, th) => n + th.unread, 0)

  // keep the newest message in view
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [active, thread.messages.length])

  const open = (i: number) => {
    setActive(i)
    setShowThread(true)
    setThreads((all) => all.map((th, j) => (j === i ? { ...th, unread: 0 } : th)))
  }

  const send = () => {
    const text = draft.trim()
    if (!text) return
    setThreads((all) => all.map((th, j) => (j === active ? { ...th, lastAt: t.justNow, messages: [...th.messages, { from: "me", text, at: t.justNow }] } : th)))
    setDraft("")
    inputRef.current?.focus()
  }

  return (
    <div className="grid h-[calc(100dvh-8.5rem)] min-h-[30rem] grid-cols-1 overflow-hidden rounded-tile border border-line lg:h-[calc(100dvh-10.5rem)] lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]">
      {/* conversations */}
      <section aria-label={t.listLabel} className={cn("min-h-0 flex-col border-line lg:flex lg:border-r", showThread ? "hidden" : "flex")}>
        <div className="grid gap-3 border-b border-line p-4">
          <label className="relative block">
            <span className="sr-only">{t.search}</span>
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-body" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-10 text-14 text-ink outline-none placeholder:text-body/70 focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10"
            />
          </label>
          <div role="group" aria-label={t.listLabel} className="inline-flex w-fit gap-1 rounded-full bg-paper p-1">
            {(["all", "unread"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full px-4 text-14 font-medium transition-colors",
                  filter === key ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-body hover:text-ink",
                )}
              >
                {t.filters[key]}
                {key === "unread" && unreadTotal > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-12 font-semibold text-white tabular-nums">
                    {formatNumber(unreadTotal, locale)}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <p className="p-6 text-center text-14 text-body">{t.empty}</p>
        ) : (
          <ul className="min-h-0 flex-1 overflow-y-auto p-2">
            {list.map(({ th, i }) => {
              const last = lastOf(th)
              const SIcon = navIcons[th.service as ServiceKey]
              const current = i === active
              return (
                <li key={th.name}>
                  <button
                    type="button"
                    onClick={() => open(i)}
                    aria-current={current ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-card p-3 text-left transition-colors",
                      current ? "lg:bg-paper" : "hover:bg-paper/70",
                    )}
                  >
                    <span className="relative shrink-0">
                      <AvatarPhoto who={people[i % people.length]} size={48} />
                      {th.online && <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full bg-success ring-2 ring-white" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-16 text-ink", th.unread ? "font-bold" : "font-semibold")}>{th.name}</span>
                        <span className={cn("shrink-0 text-12", th.unread ? "font-semibold text-ink" : "text-body")}>{th.lastAt}</span>
                      </span>
                      <span className="mt-0.5 flex items-center gap-2">
                        <SIcon aria-hidden className="size-3.5 shrink-0 text-body" />
                        <span className={cn("min-w-0 flex-1 truncate text-14", th.unread ? "font-medium text-ink" : "text-body")}>
                          {last.from === "me" && `${t.you}: `}
                          {last.text}
                        </span>
                        {th.unread > 0 && (
                          <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-ink px-1.5 text-12 font-semibold text-white tabular-nums">
                            {formatNumber(th.unread, locale)}
                            <span className="sr-only">{t.unread.replace("{n}", "")}</span>
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* open chat */}
      <section aria-label={thread.name} className={cn("min-h-0 min-w-0 flex-col lg:flex", showThread ? "flex" : "hidden")}>
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-3 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => setShowThread(false)}
            aria-label={t.back}
            className="grid size-10 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-paper lg:hidden"
          >
            <ArrowLeft aria-hidden className="size-5" />
          </button>
          <span className="relative shrink-0">
            <AvatarPhoto who={people[active % people.length]} size={44} />
            {thread.online && <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full bg-success ring-2 ring-white" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2">
              <span className="truncate text-18 font-semibold text-ink">{thread.name}</span>
              <span className="shrink-0 text-12 text-body">{thread.online ? t.online : t.offline}</span>
            </p>
            <p className="flex items-center gap-1.5 text-14 text-body">
              <Icon aria-hidden className="size-3.5 shrink-0" />
              <span className="truncate">
                {services[thread.service as ServiceKey].title} · {thread.context}
              </span>
            </p>
          </div>
          <div className="flex w-full items-center gap-2 2xl:w-auto">
            <TaskStatusBadge status={liveStatus(thread)} label={statusLabels[liveStatus(thread)]} />
            <span className="text-14 font-semibold text-ink tabular-nums">{formatTaka(thread.amount * 100, locale)}</span>
            <Link
              href={`${bookingsHref}/${thread.bookingId}`}
              className="ml-auto inline-flex h-10 items-center rounded-full border border-line px-4 text-14 font-medium text-ink transition-colors hover:bg-paper 2xl:ml-2"
            >
              {t.viewBooking}
            </Link>
          </div>
        </header>

        <p className="flex items-start gap-2 border-b border-line bg-paper px-4 py-2.5 text-14 text-ink sm:px-5">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          {t.safety}
        </p>

        <div ref={logRef} role="log" aria-live="polite" aria-label={thread.name} className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-5">
          <ol className="grid gap-2">
            {thread.messages.map((m, i) => {
              const prev = thread.messages[i - 1]
              const grouped = prev && prev.from === m.from && !m.day
              return (
                <li key={i} className={cn("grid", grouped ? "mt-0" : "mt-2")}>
                  {m.day && (
                    <p className="mb-3 justify-self-center rounded-full bg-paper px-3 py-1 text-12 font-medium text-body">{m.day}</p>
                  )}
                  {m.from === "system" ? (
                    <p className="flex max-w-md items-start gap-2 justify-self-center rounded-card border border-line px-3 py-2 text-14 text-body">
                      <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-ink" />
                      <span>
                        {m.text} <span className="text-12 whitespace-nowrap">· {m.at}</span>
                      </span>
                    </p>
                  ) : (
                    <div className={cn("grid max-w-[85%] gap-1 sm:max-w-[70%]", m.from === "me" ? "justify-items-end justify-self-end" : "justify-items-start justify-self-start")}>
                      <p
                        className={cn(
                          "rounded-[20px] px-4 py-2.5 text-16 leading-snug whitespace-pre-line",
                          m.from === "me" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-paper text-ink",
                        )}
                      >
                        <span className="sr-only">{m.from === "me" ? t.you : thread.name}: </span>
                        {m.text}
                      </p>
                      <span className="px-1 text-12 text-body">{m.at}</span>
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
          className="flex items-end gap-2 border-t border-line p-3 sm:p-4"
        >
          <button
            type="button"
            onClick={() => toast(t.attachSoon)}
            aria-label={t.attach}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper"
          >
            <ImagePlus aria-hidden className="size-5" />
          </button>
          <label className="min-w-0 flex-1">
            <span className="sr-only">{t.placeholder}</span>
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder={t.placeholder}
              className="block max-h-32 min-h-11 w-full resize-none rounded-[22px] border border-line bg-white px-4 py-2.5 text-16 text-ink outline-none [field-sizing:content] placeholder:text-body/70 focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10"
            />
          </label>
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label={t.send}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-opacity disabled:opacity-30"
          >
            <ArrowUp aria-hidden className="size-5" />
          </button>
        </form>
      </section>
    </div>
  )
}
