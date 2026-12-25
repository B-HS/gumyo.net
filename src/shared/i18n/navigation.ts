import { useLocale } from 'next-intl'
import { createNavigation } from 'next-intl/navigation'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { type createLocaleRouting, routing } from '@shared/i18n/routing'

/** Creates the links and redirects of a site whose locale prefixes differ from the shared `routing`. */
export const createSiteNavigation = (siteRouting: ReturnType<typeof createLocaleRouting>) => createNavigation(siteRouting)

export const { Link, getPathname, redirect, useRouter } = createSiteNavigation(routing)

export const usePathname = () => {
    const pathname = useSitePathname()
    const localeSegment = `/${useLocale()}`

    if (pathname === localeSegment) return '/'
    return pathname.startsWith(`${localeSegment}/`) ? pathname.slice(localeSegment.length) : pathname
}
