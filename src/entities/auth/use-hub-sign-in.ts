'use client'

import { useEffect, useState } from 'react'
import type { AuthFailure } from '@entities/auth/auth-error'
import { createHubSignInPath } from '@entities/auth/hub-sign-in-path'
import type { SocialProvider } from '@shared/constants/auth'
import { HTTP_STATUS } from '@shared/constants/http-status'

type HubSignInOptions = Parameters<typeof createHubSignInPath>[0]

/** Asks for the address without following it, because a document would show the answer of a hub that is down as it is. Browsers hide the redirect behind the status 0. */
const findStartFailure = async (path: string): Promise<AuthFailure | null> => {
    try {
        const { status } = await fetch(path, { redirect: 'manual', cache: 'no-store' })
        return status < HTTP_STATUS.BAD_REQUEST ? null : { kind: 'response', status }
    } catch {
        return { kind: 'network' }
    }
}

/**
 * Leaves for GitHub or Google. `pendingProvider` stays set until the browser has left. It is cleared when the visitor comes back with the back button,
 * and when the page asks before it is left and the visitor stays.
 * When the hub cannot begin the sign-in, the visitor stays and `failure` is set. A later failure comes back in the address, as `createHubSignInPath` describes.
 */
export const useHubSignIn = () => {
    const [pendingProvider, setPendingProvider] = useState<SocialProvider | null>(null)
    const [failure, setFailure] = useState<AuthFailure | null>(null)

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
        if (event.defaultPrevented) setTimeout(() => setPendingProvider(null))
    }

    const signIn = async (options: HubSignInOptions) => {
        const path = createHubSignInPath(options)
        setFailure(null)
        setPendingProvider(options.provider)

        const startFailure = await findStartFailure(path)
        if (startFailure === null) {
            window.addEventListener('beforeunload', handleBeforeUnload, { once: true })
            window.location.assign(path)
            return
        }

        setFailure(startFailure)
        setPendingProvider(null)
    }

    useEffect(() => {
        const handlePageShow = ({ persisted }: PageTransitionEvent) => {
            if (persisted) setPendingProvider(null)
        }

        window.addEventListener('pageshow', handlePageShow)
        return () => window.removeEventListener('pageshow', handlePageShow)
    }, [])

    return { pendingProvider, failure, signIn }
}
