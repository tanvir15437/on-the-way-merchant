"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowDownWideNarrow, ArrowRight, CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleX, Hourglass, Loader, Search } from "lucide-react"
import { AvatarPhoto } from "@/components/shared/avatar-photo"
import { TaskStatusBadge, type TaskStatus } from "@/components/shared/status-badge"
import { navIcons, serviceKeys, type ServiceKey } from "@/components/site/nav-icons"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/dictionaries"
import { useDemo } from "@/lib/demo-store"
import { bookingsView, type BookingView } from "@/lib/market"
import { formatNumber, formatTaka } from "@/lib/money"
import { cn } from "@/lib/utils"
import { StatStrip } from "./stat-strip"

type B = Dictionary["portal"]["bookings"]
type Row = BookingView

const activeStatuses: TaskStatus[] = ["open", "assigned", "funded", "in_progress"]

/** Counts strip and list over the sample bookings plus the ones made in this browser. */
export function BookingsOverview({
  t,
  services,
  statusLabels,
  locale,
  bookingsHref,
}: {
  t: B
  services: Dictionary["nav"]["serviceItems"]
  statusLabels: Dictionary["status"]["task"]
  locale: Locale
  bookingsHref: string
}) {
  const s = useDemo()
  const rows = useMemo(() => bookingsView(t.rows, s), [t.rows, s])
  const count = (fn: (x: TaskStatus) => boolean) => formatNumber(rows.filter((r) => fn(r.status)).length, locale)
  return (
    <>
      <StatStrip
        stats={[
          { label: t.stats.all, value: formatNumber(rows.length, locale), icon: CalendarCheck },
          { label: t.stats.active, value: count((x) => activeStatuses.includes(x)), icon: Loader },
          { label: t.stats.awaiting, value: count((x) => x === "awaiting_confirmation"), icon: Hourglass },
          { label: t.stats.completed, value: count((x) => x === "completed"), icon: CircleCheck },
          { label: t.stats.cancelled, value: count((x) => x === "cancelled"), icon: CircleX },
        ]}
      />
      <BookingsTable t={t} rows={rows} services={services} statusLabels={statusLabels} locale={locale} bookingsHref={bookingsHref} />
    </>
  )
}

/** Small select in the filter row: native, so it works with keyboard and screen readers as is. */
function FilterSelect({
  label,
  value,
  onChange,
  options,
  icon,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: { value: string; label: string }[]
  icon?: React.ReactNode
}) {
  return (
    <label className="relative inline-flex min-w-0 flex-1 sm:flex-none">
      <span className="sr-only">{label}</span>
      {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink">{icon}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-11 w-full appearance-none rounded-full border border-line bg-white pr-10 text-14 font-medium text-ink outline-none transition-colors hover:bg-paper focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10",
          icon ? "pl-10" : "pl-4",
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink" />
    </label>
  )
}

/**
 * Bookings list (structure from the team dashboard's leads table): service tabs, search, status / role / sort,
 * then a table on wide screens and cards below 1280px, with page size and pages. All filtering is client-side
 * over the demo rows until the API exists.
 */
export function BookingsTable({
  t,
  rows,
  services,
  statusLabels,
  locale,
  bookingsHref,
}: {
  t: B
  rows: Row[]
  services: Dictionary["nav"]["serviceItems"]
  statusLabels: Dictionary["status"]["task"]
  locale: Locale
  bookingsHref: string
}) {
  const [tab, setTab] = useState<"all" | ServiceKey>("all")
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [role, setRole] = useState("all")
  const [sort, setSort] = useState<"recent" | "amount">("recent")
  const [perPage, setPerPage] = useState(6)
  const [page, setPage] = useState(1)

  const indexed = useMemo(() => rows.map((row, i) => ({ row, i })), [rows])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = indexed.filter(
      ({ row }) =>
        (tab === "all" || row.service === tab) &&
        (status === "all" || row.status === status) &&
        (role === "all" || row.role === role) &&
        (!q || [row.name, row.where, row.message, row.title].some((v) => v.toLowerCase().includes(q))),
    )
    return sort === "amount" ? [...list].sort((a, b) => b.row.amount - a.row.amount) : list
  }, [indexed, tab, status, role, sort, query])

  const pages = Math.max(1, Math.ceil(filtered.length / perPage))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * perPage, current * perPage)
  const statuses = [...new Set(rows.map((r) => r.status))] as TaskStatus[]
  const reset = () => {
    setQuery("")
    setStatus("all")
    setRole("all")
    setTab("all")
    setPage(1)
  }
  // every control goes back to page 1, so the reader never lands on an empty page
  const set = <T,>(fn: (v: T) => void) => (v: T) => {
    fn(v)
    setPage(1)
  }

  return (
    <div className="min-w-0 rounded-tile border border-line p-3 sm:p-5">
      {/* tabs */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div role="group" aria-label={t.columns.service} className="inline-flex gap-1 rounded-full bg-paper p-1">
          {(["all", ...serviceKeys] as const).map((key) => {
            const Icon = key === "all" ? null : navIcons[key]
            const selected = tab === key
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                onClick={() => set(setTab)(key)}
                className={cn(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-14 font-medium whitespace-nowrap transition-colors",
                  selected ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-body hover:text-ink",
                )}
              >
                {Icon && <Icon aria-hidden className="size-4" />}
                {key === "all" ? t.tabs.all : services[key].title}
              </button>
            )
          })}
        </div>
      </div>

      {/* search + filters */}
      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block lg:w-80">
          <span className="sr-only">{t.search}</span>
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-body" />
          <input
            type="search"
            value={query}
            onChange={(e) => set(setQuery)(e.target.value)}
            placeholder={t.search}
            className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-10 text-14 text-ink outline-none placeholder:text-body/70 focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <FilterSelect
            label={t.status}
            value={status}
            onChange={set(setStatus)}
            options={[{ value: "all", label: t.anyStatus }, ...statuses.map((s) => ({ value: s, label: statusLabels[s] }))]}
          />
          <FilterSelect
            label={t.role}
            value={role}
            onChange={set(setRole)}
            options={[
              { value: "all", label: t.anyRole },
              { value: "requested", label: t.roles.requested },
              { value: "doing", label: t.roles.doing },
            ]}
          />
          <FilterSelect
            label={t.sort.recent}
            value={sort}
            onChange={(v) => set(setSort)(v as "recent" | "amount")}
            icon={<ArrowDownWideNarrow aria-hidden className="size-4" />}
            options={[
              { value: "recent", label: t.sort.recent },
              { value: "amount", label: t.sort.amount },
            ]}
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="mt-6 grid place-items-center gap-3 rounded-card bg-paper px-6 py-14 text-center">
          <p className="text-16 text-body">{t.empty}</p>
          <button type="button" onClick={reset} className="min-h-tap text-16 font-semibold text-ink underline underline-offset-4">
            {t.clear}
          </button>
        </div>
      ) : (
        <>
          {/* table, wide screens */}
          <div className="mt-6 hidden xl:block">
            <table className="w-full table-fixed text-left">
              <colgroup>
                <col className="w-[17%]" />
                <col className="w-[7%]" />
                <col className="w-[20%]" />
                <col className="w-[15%]" />
                <col className="w-[11%]" />
                <col className="w-[14%]" />
                <col className="w-[9%]" />
                <col className="w-[7%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-line text-14 text-body">
                  {[t.columns.member, t.columns.service, t.columns.lastMessage, t.columns.where, t.columns.when, t.columns.status].map((c) => (
                    <th key={c} scope="col" className="px-3 pb-3 font-medium">
                      {c}
                    </th>
                  ))}
                  <th scope="col" className="px-3 pb-3 text-right font-medium">
                    {t.columns.amount}
                  </th>
                  <th scope="col" className="px-3 pb-3 text-right font-medium">
                    {t.columns.actions}
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ row }) => {
                  const Icon = navIcons[row.service as ServiceKey]
                  return (
                    <tr key={row.id} className="border-b border-line last:border-0 hover:bg-paper/60">
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <AvatarPhoto who={row.who} size={40} />
                          <div className="min-w-0">
                            <p className="truncate text-16 font-semibold text-ink">{row.name}</p>
                            <p className="truncate text-14 text-body">{t.roles[row.role as keyof B["roles"]]}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <span title={services[row.service as ServiceKey].title} className="grid size-10 place-items-center rounded-full bg-paper text-ink">
                          <Icon aria-hidden className="size-4.5" />
                          <span className="sr-only">{services[row.service as ServiceKey].title}</span>
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <p className="truncate text-16 text-ink">{row.message || row.title}</p>
                        <p className="truncate text-14 text-body">{row.messageAt}</p>
                      </td>
                      <td className="truncate px-3 py-4 text-16 text-ink">{row.where}</td>
                      <td className="truncate px-3 py-4 text-14 text-body">{row.when}</td>
                      <td className="px-3 py-4">
                        <TaskStatusBadge status={row.status as TaskStatus} label={statusLabels[row.status as TaskStatus]} />
                      </td>
                      <td className="px-3 py-4 text-right text-16 font-semibold whitespace-nowrap text-ink tabular-nums">{formatTaka(row.amount * 100, locale)}</td>
                      <td className="px-3 py-4 text-right">
                        <Link
                          href={`${bookingsHref}/${row.id}`}
                          aria-label={`${t.more}: ${row.title}`}
                          className="inline-grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper"
                        >
                          <ArrowRight aria-hidden className="size-4" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* cards, below 1280px */}
          <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {shown.map(({ row }) => {
              const Icon = navIcons[row.service as ServiceKey]
              return (
                <li key={row.id} className="flex flex-col gap-4 rounded-card border border-line p-4">
                  <div className="flex items-center gap-3">
                    <AvatarPhoto who={row.who} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-16 font-semibold text-ink">{row.name}</p>
                      <p className="flex items-center gap-1.5 truncate text-14 text-body">
                        <Icon aria-hidden className="size-3.5 shrink-0" />
                        {services[row.service as ServiceKey].title} · {t.roles[row.role as keyof B["roles"]]}
                      </p>
                    </div>
                    <Link
                      href={`${bookingsHref}/${row.id}`}
                      aria-label={`${t.more}: ${row.title}`}
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper"
                    >
                      <ArrowRight aria-hidden className="size-4" />
                    </Link>
                  </div>
                  <div className="rounded-card bg-paper px-3 py-2.5">
                    <p className="line-clamp-2 text-14 text-ink">{row.message || row.title}</p>
                    <p className="mt-0.5 text-12 text-body">{row.messageAt}</p>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div className="min-w-0">
                      <p className="truncate text-14 font-medium text-ink">{row.where}</p>
                      <p className="text-12 text-body">{row.when}</p>
                    </div>
                    <p className="font-display text-24 leading-none font-semibold whitespace-nowrap text-ink tabular-nums">{formatTaka(row.amount * 100, locale)}</p>
                  </div>
                  <TaskStatusBadge status={row.status as TaskStatus} label={statusLabels[row.status as TaskStatus]} />
                </li>
              )
            })}
          </ul>
        </>
      )}

      {/* page size + pages */}
      <div className="mt-5 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-14 text-body">
          <span>{t.show}</span>
          <div className="w-20">
            <FilterSelect
              label={`${t.show} ${t.perPage}`}
              value={String(perPage)}
              onChange={(v) => set(setPerPage)(Number(v))}
              options={[6, 12].map((n) => ({ value: String(n), label: formatNumber(n, locale) }))}
            />
          </div>
          <span>{t.perPage}</span>
          <span aria-live="polite" className="ml-auto sm:ml-3">
            {t.showing
              .replace("{from}", formatNumber(filtered.length ? (current - 1) * perPage + 1 : 0, locale))
              .replace("{to}", formatNumber(Math.min(current * perPage, filtered.length), locale))
              .replace("{total}", formatNumber(filtered.length, locale))}
          </span>
        </div>
        <nav aria-label={t.pagination} className="flex items-center gap-1.5 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => setPage(current - 1)}
            disabled={current === 1}
            aria-label={t.prev}
            className="grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper disabled:opacity-40"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPage(n)}
              aria-label={t.page.replace("{n}", String(n))}
              aria-current={n === current ? "page" : undefined}
              className={cn(
                "grid size-10 place-items-center rounded-full text-14 font-semibold tabular-nums transition-colors",
                n === current ? "bg-ink text-white" : "border border-line text-ink hover:bg-paper",
              )}
            >
              {formatNumber(n, locale)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPage(current + 1)}
            disabled={current === pages}
            aria-label={t.next}
            className="grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper disabled:opacity-40"
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </nav>
      </div>
    </div>
  )
}
