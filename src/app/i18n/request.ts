import { type AbstractIntlMessages, hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { headers } from 'next/headers'
import { SITE_REQUEST_HEADER, type SiteId, SITES } from '@shared/constants/site'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import { type Locale, LOCALE_REQUEST_HEADER } from '@shared/i18n/locale'
import { getSiteLocales } from '@shared/lib/seo/localized-url'

type MessageLoader = () => Promise<{ default: AbstractIntlMessages }>
type SiteIntl = { timeZone: string; messages: { ko: MessageLoader } & Partial<Record<Locale, MessageLoader>> }

const SITE_INTL = {
    'iidx-rank': {
        timeZone: 'Asia/Tokyo',
        messages: {
            ko: () => import('@shared/iidx-rank/messages/ko.json'),
            ja: () => import('@shared/iidx-rank/messages/ja.json'),
            en: () => import('@shared/iidx-rank/messages/en.json'),
        },
    },
    'mail': {
        timeZone: 'Asia/Seoul',
        messages: {
            ko: () => import('@shared/mail/messages/ko.json'),
            en: () => import('@shared/mail/messages/en.json'),
        },
    },
    'portfolio': {
        timeZone: 'Asia/Seoul',
        messages: {
            ko: () => import('@shared/portfolio/messages/ko.json'),
            ja: () => import('@shared/portfolio/messages/ja.json'),
        },
    },
    'rbms': {
        timeZone: 'Asia/Seoul',
        messages: {
            ko: () => import('@shared/rbms/messages/ko.json'),
            ja: () => import('@shared/rbms/messages/ja.json'),
            en: () => import('@shared/rbms/messages/en.json'),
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
} as const satisfies Partial<Record<SiteId, SiteIntl>>

const isTranslatedSite = (value: string | null): value is keyof typeof SITE_INTL => value !== null && Object.hasOwn(SITE_INTL, value)

const requestConfig = getRequestConfig(async ({ locale: explicitLocale }) => {
    const requestHeaders = await headers()
    const site = requestHeaders.get(SITE_REQUEST_HEADER)
    if (!isTranslatedSite(site)) throw new Error(`번역 문구가 없는 사이트다: ${site}`)

    const requestedLocale = explicitLocale ?? requestHeaders.get(LOCALE_REQUEST_HEADER)
    const locale = hasLocale(getSiteLocales(site), requestedLocale) ? requestedLocale : SITES[site].defaultLocale
    const { timeZone, messages }: SiteIntl = SITE_INTL[site]
    const { default: siteMessages } = await (messages[locale] ?? messages.ko)()

    return { locale, timeZone, messages: { ...siteMessages, ui: COMMON_MESSAGES[locale] } }
})

export default requestConfig
