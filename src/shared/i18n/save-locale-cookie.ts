import { type Locale, LOCALE_COOKIE_MAX_AGE_SECONDS } from '@shared/i18n/locale'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'

/** Keeps the language that was chosen on a site without a language in its addresses. */
export const saveLocaleCookie = (cookieName: string, locale: Locale) => writeBrowserCookie(cookieName, locale, LOCALE_COOKIE_MAX_AGE_SECONDS)
