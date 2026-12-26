'use client'

import type { FC } from 'react'
import { useSessionUser } from '@entities/rbms/auth/auth.query'

/** Keeps reading who is signed in on pages without the shell, such as a 404, so that going back never shows the data of somebody who has left. */
export const SessionWatcher: FC = () => {
    useSessionUser()

    return null
}
