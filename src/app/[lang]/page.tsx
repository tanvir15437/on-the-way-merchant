import { redirect } from "next/navigation"
import { href } from "@/config/routes"
import { getLocale } from "@/i18n/dictionaries"

/**
 * The merchant app has no home page of its own: /bn and /en open the dashboard.
 * DEMO: there is no session yet; once log in works, send visitors without one to "login".
 */
export default async function MerchantHome() {
  redirect(href(await getLocale(), "dashboard"))
}
