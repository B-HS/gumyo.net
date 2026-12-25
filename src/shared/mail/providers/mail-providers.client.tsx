'use client'

import type { FC, PropsWithChildren } from 'react'
import { useLoginSessionCleanup } from '@shared/mail/hooks/use-login-session-cleanup'
import { useRequestFailures } from '@shared/mail/hooks/use-request-failures'
import { useServiceWorker } from '@shared/mail/hooks/use-service-worker'
import { useSessionEndListener } from '@shared/mail/hooks/use-session-end-listener'

export const MailProviders: FC<PropsWithChildren> = ({ children }) => {
    useRequestFailures()
    useLoginSessionCleanup()
    useSessionEndListener()
    useServiceWorker()

    return children
}
