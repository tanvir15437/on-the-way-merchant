"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowLeft,
  BadgeCheck,
  Bell,
  CalendarCheck,
  ChartLine,
  FileText,
  HandCoins,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Moon,
  PanelLeft,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  SunMedium,
  UserRound,
  Wallet,
  type LucideIcon,
} from "lucide-react"
import { AvatarPhoto } from "@/components/shared/avatar-photo"
import { Logo, LogoMark } from "@/components/site/logo"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useDemo } from "@/lib/demo-store"
import { logOut, useSession } from "@/lib/session"
import { cn } from "@/lib/utils"

/** Icons by nav key, so the server only passes plain data. */
const icons: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  forYou: Sparkles,
  preferences: SlidersHorizontal,
  messages: MessageCircle,
  bookings: CalendarCheck,
  myPosts: FileText,
  myOffers: HandCoins,
  wallet: Wallet,
  earnings: ChartLine,
  verification: BadgeCheck,
  profile: UserRound,
  settings: Settings,
}

export type PortalNav = {
  label: string
  search: { label: string; action: string }
  newPost: { label: string; href: string }
  groups: { label: string; items: { key: string; label: string; href: string }[] }[]
  backToSite: { label: string; href: string }
  logout: { label: string; href: string }
  toggle: string
  notifications: { label: string; href: string; seededUnread: string[] }
  profile: { label: string; href: string }
  user: { name: string; fullName: string; role: string }
  greeting: { morning: string; afternoon: string; evening: string; hello: string }
  brandHref: string
}

/** "Good morning" etc. from the reader's own clock. Set after mount, so server and client HTML match. */
function useGreeting(g: PortalNav["greeting"]) {
  const [state, setState] = useState<{ text: string; Icon: LucideIcon }>({ text: g.hello, Icon: SunMedium })
  useEffect(() => {
    const h = new Date().getHours()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock is only known in the browser
    setState(h < 12 ? { text: g.morning, Icon: Sun } : h < 17 ? { text: g.afternoon, Icon: SunMedium } : { text: g.evening, Icon: Moon })
  }, [g])
  return state
}

const item = "flex h-11 items-center gap-3 rounded-full text-16 font-medium transition-colors"

type NavProps = { nav: PortalNav; collapsed: boolean; onNavigate?: () => void }

function ActiveNavGroups(props: NavProps) {
  return <NavGroups {...props} pathname={usePathname()} />
}

function NavGroups({ nav, collapsed, onNavigate, pathname }: NavProps & { pathname: string }) {
  return (
        <nav aria-label={nav.label} className="grid gap-5">
          {nav.groups.map((group) => (
            <div key={group.label}>
              <p className={cn("px-4 pb-1.5 text-12 font-semibold tracking-wide text-body uppercase", collapsed && "sr-only")}>{group.label}</p>
              <ul className="grid gap-0.5">
                {group.items.map((link) => {
                  const Icon = icons[link.key]
                  const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
                  return (
                    <li key={link.key}>
                      <Link
                        href={link.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        aria-label={collapsed ? link.label : undefined}
                        title={collapsed ? link.label : undefined}
                        className={cn(
                          item,
                          collapsed ? "justify-center" : "px-4",
                          active ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-black/[0.06]" : "text-body hover:bg-white/70 hover:text-ink",
                        )}
                      >
                        <Icon aria-hidden className="size-4.5 shrink-0" strokeWidth={active ? 2.2 : 1.8} />
                        {!collapsed && link.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
  )
}

function Sidebar({ nav, collapsed, onNavigate }: NavProps) {

  return (
    <div className="flex min-h-full flex-col gap-6 px-3 py-4 [&>*]:shrink-0">
      <Link href={nav.brandHref} onClick={onNavigate} className={cn("flex h-11 items-center rounded-lg", collapsed ? "justify-center" : "px-2")}>
        {collapsed ? <LogoMark /> : <Logo />}
      </Link>

      {!collapsed && (
        <form action={nav.search.action} role="search" className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-body" />
          <input
            name="q"
            type="search"
            aria-label={nav.search.label}
            placeholder={nav.search.label}
            className="h-11 w-full rounded-full border border-line bg-white pr-4 pl-10 text-14 text-ink outline-none placeholder:text-body/70 focus-visible:border-ink focus-visible:ring-3 focus-visible:ring-ink/10"
          />
        </form>
      )}

      <Link
        href={nav.newPost.href}
        onClick={onNavigate}
        aria-label={collapsed ? nav.newPost.label : undefined}
        title={collapsed ? nav.newPost.label : undefined}
        className={cn(item, "justify-center bg-ink text-white hover:bg-ink-soft", !collapsed && "px-4")}
      >
        <Plus aria-hidden className="size-4.5 shrink-0" />
        {!collapsed && nav.newPost.label}
      </Link>

      {/* the active link needs the URL, which a dynamic page (e.g. /bookings/[id]) only knows at request time */}
      <Suspense fallback={<NavGroups nav={nav} collapsed={collapsed} onNavigate={onNavigate} pathname="" />}>
        <ActiveNavGroups nav={nav} collapsed={collapsed} onNavigate={onNavigate} />
      </Suspense>

      <Link
        href={nav.backToSite.href}
        onClick={onNavigate}
        title={collapsed ? nav.backToSite.label : undefined}
        aria-label={collapsed ? nav.backToSite.label : undefined}
        className={cn(item, "mt-auto text-body hover:bg-white/70 hover:text-ink", collapsed ? "justify-center" : "px-4")}
      >
        <ArrowLeft aria-hidden className="size-4.5 shrink-0" />
        {!collapsed && nav.backToSite.label}
      </Link>
      <LogoutButton nav={nav} collapsed={collapsed} />
    </div>
  )
}

/** DEMO log out: clears the shared session cookie and goes to the website. */
function LogoutButton({ nav, collapsed }: { nav: PortalNav; collapsed: boolean }) {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => {
        logOut()
        router.push(nav.logout.href)
      }}
      title={collapsed ? nav.logout.label : undefined}
      aria-label={collapsed ? nav.logout.label : undefined}
      className={cn(item, "text-body hover:bg-white/70 hover:text-ink", collapsed ? "justify-center" : "px-4")}
    >
      <LogOut aria-hidden className="size-4.5 shrink-0" />
      {!collapsed && nav.logout.label}
    </button>
  )
}

/** Unread notifications: this browser's activity after the last "mark all read", plus the sample ones until then. */
function useUnread(seeded: string[]) {
  const s = useDemo()
  return useMemo(() => {
    const events = s.events.filter((e) => e.at > s.readAt && !s.readIds.includes(e.id)).length
    const seeds = s.readAt === 0 ? seeded.filter((id) => !s.readIds.includes(id)).length : 0
    return events + seeds
  }, [s, seeded])
}

/**
 * Logged-in frame (reference: the team's own admin dashboard): sidebar with grouped links on a light grey ground,
 * content in a white rounded panel with a top bar (menu toggle, greeting, notifications, avatar).
 * Desktop: the toggle collapses the sidebar to icons. Below 1024px: the toggle opens it as a drawer.
 */
export function PortalShell({ nav, languageSwitch, children }: { nav: PortalNav; languageSwitch: React.ReactNode; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [open, setOpen] = useState(false)
  const { text, Icon } = useGreeting(nav.greeting)
  const session = useSession()
  const unread = useUnread(nav.notifications.seededUnread)

  return (
    <div className="min-h-dvh bg-paper lg:flex">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 overflow-y-auto transition-[width] duration-(--duration-base) lg:block",
          collapsed ? "w-20" : "w-68",
        )}
      >
        <Sidebar nav={nav} collapsed={collapsed} />
      </aside>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-paper p-0 sm:max-w-72">
          <SheetTitle className="sr-only">{nav.label}</SheetTitle>
          <Sidebar nav={nav} collapsed={false} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="min-w-0 flex-1 p-2 lg:py-3 lg:pr-3 lg:pl-0">
        <div className="min-h-[calc(100dvh-1rem)] rounded-tile bg-white ring-1 ring-black/[0.05] lg:min-h-[calc(100dvh-1.5rem)]">
          <header className="flex h-16 items-center gap-3 border-b border-line px-3 sm:px-5 lg:h-18 lg:px-6">
            <button
              type="button"
              aria-label={nav.toggle}
              aria-expanded={open || !collapsed}
              onClick={() => (window.matchMedia("(min-width: 64rem)").matches ? setCollapsed((c) => !c) : setOpen(true))}
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-paper"
            >
              <PanelLeft aria-hidden className="size-5" />
            </button>
            <p className="flex min-w-0 items-center gap-2 text-18 font-medium text-ink sm:text-20">
              <span className="truncate">
                {text}, {session?.name || nav.user.name}!
              </span>
              <Icon aria-hidden className="size-5 shrink-0 text-warning" />
            </p>
            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              <div className="hidden sm:block">{languageSwitch}</div>
              <Link
                href={nav.notifications.href}
                aria-label={unread ? `${nav.notifications.label} (${unread})` : nav.notifications.label}
                className="relative grid size-11 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper"
              >
                <Bell aria-hidden className="size-5" />
                {unread > 0 && (
                  <span aria-hidden className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-12 font-semibold text-white tabular-nums ring-2 ring-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              <Link href={nav.profile.href} aria-label={nav.profile.label} className="rounded-full ring-offset-2 hover:ring-2 hover:ring-line">
                <AvatarPhoto who="man1" size={44} />
              </Link>
            </div>
          </header>
          <div className="px-3 py-6 sm:px-5 lg:px-8 lg:py-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
