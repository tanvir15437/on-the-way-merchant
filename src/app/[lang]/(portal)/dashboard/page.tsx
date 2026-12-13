import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, CalendarCheck, CalendarDays, CircleCheck, Info, ReceiptText, Star, Wallet } from "lucide-react"
import { TodoList } from "@/components/portal/activity"
import { AreaChart, ServiceGauge, StatusBars } from "@/components/portal/charts"
import { TopMatches } from "@/components/portal/for-you-view"
import { Panel, StatStrip } from "@/components/portal/stat-strip"
import { TaskStatusBadge, type TaskStatus } from "@/components/shared/status-badge"
import { href } from "@/config/routes"
import { demoEarnings, demoServiceCounts, demoStatusCounts } from "@/config/portal-demo"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.portal.dashboard.title }
}

const statIcons = [CalendarCheck, CircleCheck, Wallet, ReceiptText, Star]

/**
 * Member dashboard (structure from the team's own admin dashboard): what needs the member → KPI strip → earnings by month next to
 * bookings by status → completed by service next to what's coming up. DEMO data (config/portal-demo.ts).
 */
export default async function DashboardPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  const d = t.portal.dashboard

  return (
    <div className="grid grid-cols-1 gap-6 lg:gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-32 leading-[1.1] font-semibold text-ink sm:text-40">{d.title}</h1>
          <p className="mt-2 flex items-center gap-2 text-14 text-body">
            <Info aria-hidden className="size-4 shrink-0" /> {t.portal.demo}
          </p>
        </div>
        <p className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-4 text-16 font-medium text-ink">
          <CalendarDays aria-hidden className="size-4.5" /> {d.period}
        </p>
      </div>

      <Panel title={t.portal.todo.title} caption={t.portal.todo.caption}>
        <TodoList t={t.portal} locale={locale} links={{ bookings: href(locale, "bookings"), myPosts: href(locale, "myPosts"), dashboard: href(locale, "dashboard") }} />
      </Panel>

      <StatStrip stats={d.stats.map((s, i) => ({ ...s, icon: statIcons[i] }))} trendLabel={t.portal.trend.vsLastMonth} />

      <Panel
        title={d.matches.title}
        caption={d.matches.caption}
        action={
          <Link
            href={href(locale, "forYou")}
            className="inline-flex h-10 shrink-0 items-center rounded-full border border-line px-4 text-14 font-medium text-ink transition-colors hover:bg-paper"
          >
            {d.matches.seeAll}
          </Link>
        }
      >
        <TopMatches t={t.portal.forYou} m={t.portal.match} forYouHref={href(locale, "forYou")} locale={locale} />
      </Panel>

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel title={d.earnings.title} caption={d.earnings.caption} className="xl:col-span-3">
          <AreaChart labels={d.earnings.months} values={demoEarnings} series={d.earnings.series} locale={locale} />
        </Panel>
        <Panel title={d.status.title} caption={d.status.caption} className="xl:col-span-2">
          <StatusBars items={demoStatusCounts.map((s) => ({ label: t.status.task[s.status], value: s.value }))} locale={locale} />
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Panel title={d.services.title} className="xl:col-span-2">
          <ServiceGauge
            items={demoServiceCounts.map((s) => ({ label: t.nav.serviceItems[s.service].title, value: s.value }))}
            totalLabel={d.services.total}
            locale={locale}
          />
        </Panel>
        <Panel
          title={d.upcoming.title}
          className="xl:col-span-3"
          action={
            <Link
              href={href(locale, "bookings")}
              className="inline-flex h-10 shrink-0 items-center rounded-full border border-line px-4 text-14 font-medium text-ink transition-colors hover:bg-paper"
            >
              {d.upcoming.seeAll}
            </Link>
          }
        >
          <ul className="-mx-2 grid">
            {d.upcoming.items.map((item) => (
              <li key={item.title}>
                <Link
                  href={href(locale, "bookings")}
                  className="group flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card px-2 py-4 transition-colors hover:bg-paper"
                >
                  <span className="min-w-0 flex-1 basis-60">
                    <span className="block text-16 font-semibold text-ink">{item.title}</span>
                    <span className="mt-0.5 block text-14 text-body">{item.sub}</span>
                    <span className="mt-0.5 block text-14 text-ink">
                      {item.when} · {item.role}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <TaskStatusBadge status={item.status as TaskStatus} label={t.status.task[item.status as TaskStatus]} />
                    <span aria-hidden className="grid size-9 place-items-center rounded-full border border-line text-ink transition-transform group-hover:translate-x-0.5">
                      <ArrowRight className="size-4" />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
