import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { loadMessages } from '@scripts/memo/clipper/load-messages'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** Shows a screen of the clipper in the language and the brightness of the browser. */
export const mount = async (screen: ReactNode) => {
    const { locale, messages } = await loadMessages()
    const root = document.documentElement
    root.lang = locale
    root.dataset.theme = window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
    const holder = document.createElement('div')
    document.body.append(holder)
    createRoot(holder).render(
        <NextIntlClientProvider locale={locale} messages={messages} timeZone={Intl.DateTimeFormat().resolvedOptions().timeZone}>
            {screen}
        </NextIntlClientProvider>,
    )
}
