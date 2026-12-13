import type { Metadata } from "next"
import { RegisterForm } from "@/components/auth/register-form"
import { href } from "@/config/routes"
import { getDictionary, getLocale } from "@/i18n/dictionaries"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary()
  return { title: t.auth.meta.register }
}

export default async function RegisterPage() {
  const locale = await getLocale()
  const t = await getDictionary()
  return (
    <RegisterForm
      t={t.auth}
      services={t.nav.serviceItems}
      links={{
        login: href(locale, "login"),
        terms: href(locale, "terms"),
        privacy: href(locale, "privacy"),
        dashboard: href(locale, "dashboard"),
        verification: href(locale, "verification"),
      }}
    />
  )
}
