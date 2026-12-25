import 'server-only'
import { hasLocale } from 'next-intl'
import { headers } from 'next/headers'
import { SITES } from '@shared/constants/site'
import { LOCALE_REQUEST_HEADER, LOCALES } from '@shared/i18n/locale'

export const getStorageLocale = async () => {
    const locale = (await headers()).get(LOCALE_REQUEST_HEADER)
    return hasLocale(LOCALES, locale) ? locale : SITES.storage.defaultLocale
}
