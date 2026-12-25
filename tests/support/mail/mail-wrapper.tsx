import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { NextIntlClientProvider } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { COMMON_MESSAGES } from '@shared/i18n/common-messages'
import en from '@shared/mail/messages/en.json'

const MESSAGES = { ...en, ui: COMMON_MESSAGES.en }

export const createMailQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } })

export const MailIntlWrapper: FC<PropsWithChildren> = ({ children }) => (
    <NextIntlClientProvider locale='en' messages={MESSAGES} timeZone='Asia/Seoul'>
        {children}
    </NextIntlClientProvider>
)

export const createMailWrapper = (queryClient = createMailQueryClient()) => {
    const Wrapper: FC<PropsWithChildren> = ({ children }) => (
        <MailIntlWrapper>
            <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        </MailIntlWrapper>
    )
    return Wrapper
}
