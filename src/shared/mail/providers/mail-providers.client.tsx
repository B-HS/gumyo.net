'use client'

import type { FC, PropsWithChildren } from 'react'
import { useServiceWorker } from '@shared/hooks/use-service-worker'
import { useLoginSessionCleanup } from '@shared/mail/hooks/use-login-session-cleanup'
import { useRequestFailures } from '@shared/mail/hooks/use-request-failures'
import { useSessionEndListener } from '@shared/mail/hooks/use-session-end-listener'

export const MailProviders: FC<PropsWithChildren> = ({ children }) => {
    useRequestFailures()
    useLoginSessionCleanup()
    useSessionEndListener()
    useServiceWorker()

    return children
}
