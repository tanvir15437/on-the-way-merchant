import type { Metadata } from "next"
import { LoginForm } from "@/components/auth/login-form"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.auth.meta.login }
}

export default async function LoginPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  return <LoginForm t={t.auth} registerHref={href(locale, "register")} dashboardHref={href(locale, "dashboard")} demoName={t.portal.user.name} />
}
