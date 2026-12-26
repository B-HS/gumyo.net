import { mock } from 'bun:test'
import * as nextIntl from 'next-intl'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import type { LOCALES } from '@shared/i18n/locale'

type NamespaceOptions = string | { namespace?: string }

const TIME_ZONE = 'UTC'

const throwIntlError = (error: Error) => {
    throw error
}

/**
 * Replaces the translation hooks and server functions of `next-intl` for the test file. A missing key or value throws.
 * Import the tested modules dynamically after this call.
 * @param siteMessages - messages of one site. The common `ui` messages are added as in the app.
 */
export const mockNextIntl = (siteMessages: nextIntl.AbstractIntlMessages, locale: (typeof LOCALES)[number] = 'ko') => {
    const messages: nextIntl.AbstractIntlMessages = { ...siteMessages, ui: COMMON_MESSAGES[locale] }
    const formatter = nextIntl.createFormatter({ locale, timeZone: TIME_ZONE, onError: throwIntlError })
    const createTranslator = (namespace?: string) =>
        nextIntl.createTranslator<nextIntl.AbstractIntlMessages>({
            locale,
            messages,
            namespace: namespace as never,
            timeZone: TIME_ZONE,
            onError: throwIntlError,
        })
    const translators = new Map<string | undefined, ReturnType<typeof createTranslator>>()

    const getTranslator = (namespace?: string) => {
        const translator = translators.get(namespace) ?? createTranslator(namespace)
        translators.set(namespace, translator)
        return translator
    }

    mock.module('next-intl', () => ({
        ...nextIntl,
        useTranslations: getTranslator,
        useLocale: () => locale,
        useMessages: () => messages,
        useFormatter: () => formatter,
    }))

    mock.module('next-intl/server', () => ({
        getTranslations: async (options?: NamespaceOptions) => getTranslator(typeof options === 'string' ? options : options?.namespace),
        getLocale: async () => locale,
        getFormatter: async () => formatter,
        getMessages: async () => messages,
        setRequestLocale: () => {},
    }))
}
