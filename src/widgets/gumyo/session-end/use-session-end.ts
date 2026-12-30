'use client'

import { isSessionEnded } from '@shared/api/api-error'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import { useRequestErrors } from '@shared/query/use-request-errors'
import { leaveForLogin } from '@widgets/gumyo/session-end/leave-for-login'

/** Watches every query and mutation, and leaves for the login screen when one fails because the session has ended. */
export const useSessionEnd = (section: ConsoleSection) =>
    useRequestErrors((error) => {
        if (isSessionEnded(error)) void leaveForLogin(section)
    })
