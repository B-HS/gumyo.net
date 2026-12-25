import { useLocale } from 'next-intl'
import { createNavigation } from 'next-intl/navigation'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { routing } from '@shared/i18n/routing'

export const { Link, getPathname, redirect, useRouter } = createNavigation(routing)

export const usePathname = () => {
    const pathname = useSitePathname()
    const localeSegment = `/${useLocale()}`

    if (pathname === localeSegment) return '/'
    return pathname.startsWith(`${localeSegment}/`) ? pathname.slice(localeSegment.length) : pathname
}
