import { hasLocale } from 'next-intl'
import createMiddleware from 'next-intl/middleware'
import { type NextRequest, NextResponse } from 'next/server'
import type { Locale } from '@shared/i18n/locale'
import type { createLocaleRouting } from '@shared/i18n/routing'

export type LocaleStepResult =
    | { kind: 'redirect'; response: NextResponse }
    | { kind: 'continue'; locale: Locale; pathname: string; localePrefix: string; localeSegment: string; responseHeaders: [string, string][] }

type LocaleRewriterOptions = { routing: ReturnType<typeof createLocaleRouting>; redirectStatus?: 307 | 308 }

const REWRITE_HEADER = 'x-middleware-rewrite'
const NEXT_INTERNAL_HEADER_PREFIX = 'x-middleware-'

export const listPublicHeaders = (headers: Headers) => [...headers].filter(([name]) => !name.startsWith(NEXT_INTERNAL_HEADER_PREFIX))

export const createLocaleRewriter = ({ routing, redirectStatus }: LocaleRewriterOptions) => {
    const handleLocale = createMiddleware(routing)
    const isPrefixHidden = (locale: Locale) => locale === routing.defaultLocale && routing.localePrefix !== 'always'

    return (request: NextRequest): LocaleStepResult => {
        const response = handleLocale(request)

        if (response.headers.has('location')) {
            return { kind: 'redirect', response: new NextResponse(null, { status: redirectStatus ?? response.status, headers: response.headers }) }
        }

        const { pathname } = new URL(response.headers.get(REWRITE_HEADER) ?? request.url)
        const segment = pathname.split('/')[1]
        const locale = hasLocale(routing.locales, segment) ? segment : routing.defaultLocale
        const localeSegment = `/${locale}`

        return {
            kind: 'continue',
            locale,
            pathname: (segment === locale ? pathname.slice(localeSegment.length) : pathname) || '/',
            localePrefix: isPrefixHidden(locale) ? '' : localeSegment,
            localeSegment,
            responseHeaders: listPublicHeaders(response.headers),
        }
    }
}
