import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { headers } from 'next/headers'
import { SITE_REQUEST_HEADER, SITES } from '@shared/constants/site'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import { LOCALE_REQUEST_HEADER, LOCALES } from '@shared/i18n/locale'

const SITE_INTL = {
    'iidx-rank': {
        timeZone: 'Asia/Tokyo',
        messages: {
            ko: () => import('@shared/iidx-rank/messages/ko.json'),
            ja: () => import('@shared/iidx-rank/messages/ja.json'),
            en: () => import('@shared/iidx-rank/messages/en.json'),
        },
    },
    'trip': {
        timeZone: 'UTC',
        messages: {
            ko: () => import('@shared/trip/messages/ko.json'),
            ja: () => import('@shared/trip/messages/ja.json'),
            en: () => import('@shared/trip/messages/en.json'),
        },
    },
} as const

const isTranslatedSite = (value: string | null): value is keyof typeof SITE_INTL => value !== null && Object.hasOwn(SITE_INTL, value)

const requestConfig = getRequestConfig(async ({ locale: explicitLocale }) => {
    const requestHeaders = await headers()
    const site = requestHeaders.get(SITE_REQUEST_HEADER)
    if (!isTranslatedSite(site)) throw new Error(`번역 문구가 없는 사이트다: ${site}`)

    const requestedLocale = explicitLocale ?? requestHeaders.get(LOCALE_REQUEST_HEADER)
    const locale = hasLocale(LOCALES, requestedLocale) ? requestedLocale : SITES[site].defaultLocale
    const { timeZone, messages } = SITE_INTL[site]
    const { default: siteMessages } = await messages[locale]()

    return { locale, timeZone, messages: { ...siteMessages, ui: COMMON_MESSAGES[locale] } }
})

export default requestConfig
