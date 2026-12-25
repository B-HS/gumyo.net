import { hasLocale } from 'next-intl'
import { type NextRequest, NextResponse } from 'next/server'
import { type Locale, LOCALES } from '@shared/i18n/locale'
import { listPublicHeaders, type LocaleStepResult } from '@shared/i18n/rewrite-locale'

type CookieLocaleOptions = { cookieName: string; defaultLocale: Locale; renamedValues?: Readonly<Record<string, Locale>> }

const LANGUAGE_CODE_LENGTH = 2
const LOCALE_COOKIE_MAX_AGE_SECONDS = 31_536_000

const readBrowserLocale = (request: NextRequest) => {
    const language = request.headers.get('accept-language')?.slice(0, LANGUAGE_CODE_LENGTH).toLowerCase()
    return hasLocale(LOCALES, language) ? language : null
}

export const createCookieLocaleReader =
    ({ cookieName, defaultLocale, renamedValues = {} }: CookieLocaleOptions) =>
    (request: NextRequest): LocaleStepResult => {
        const saved = request.cookies.get(cookieName)?.value ?? ''
        const savedLocale = Object.hasOwn(renamedValues, saved) ? renamedValues[saved] : saved
        const locale = hasLocale(LOCALES, savedLocale) ? savedLocale : (readBrowserLocale(request) ?? defaultLocale)
        const response = new NextResponse()

        if (saved !== locale) {
            response.cookies.set(cookieName, locale, {
                path: '/',
                maxAge: LOCALE_COOKIE_MAX_AGE_SECONDS,
                sameSite: 'lax',
                secure: process.env.NODE_ENV === 'production',
            })
        }

        return {
            kind: 'continue',
            locale,
            pathname: request.nextUrl.pathname,
            localePrefix: '',
            localeSegment: '',
            responseHeaders: listPublicHeaders(response.headers),
        }
    }
