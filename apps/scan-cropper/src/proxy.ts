import { NextResponse, type NextRequest } from 'next/server'
import { LOCALES } from '@shared/i18n/locale'

const LOCALE_SEGMENTS = new Set<string>(LOCALES)
const DEFAULT_SEGMENT = 'en'

export const proxy = (request: NextRequest) => {
    const { pathname, search } = request.nextUrl
    const segments = pathname.split('/').filter(Boolean)
    const first = segments[0]

    if (first === DEFAULT_SEGMENT) {
        const nextPath = `/${segments.slice(1).join('/')}`
        return NextResponse.redirect(new URL(`${nextPath}${search}`, request.url), 308)
    }

    if (first && LOCALE_SEGMENTS.has(first)) {
        return NextResponse.next()
    }

    const url = request.nextUrl.clone()
    url.pathname = `/${DEFAULT_SEGMENT}${pathname === '/' ? '' : pathname}`
    return NextResponse.rewrite(url)
}

export const config = {
    matcher: ['/((?!_next|api|.*\\..*).*)'],
}
