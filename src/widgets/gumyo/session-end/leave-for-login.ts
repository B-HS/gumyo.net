import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import { createConsoleLoginHref } from '@shared/gumyo/lib/create-console-login-href'

const UNCONFIRMED_TOAST_ID = 'session-unconfirmed'

let pendingLeave: Promise<void> | null = null

const isSignedOut = async () => {
    try {
        const { data, error } = await authClient.getSession()
        return !error && data === null
    } catch {
        return false
    }
}

const leaveWhenSignedOut = async (section: ConsoleSection) => {
    if (await isSignedOut()) {
        const { pathname, search } = window.location
        window.location.assign(createConsoleLoginHref(section, `${pathname}${search}`))
        return
    }

    toast.error('요청을 처리하지 못했습니다.', { id: UNCONFIRMED_TOAST_ID, description: '로그인 상태를 확인하고 다시 시도하세요.' })
}

/**
 * Opens the login screen of `section` with the way back to the current address, but only after the auth server confirms that nobody is signed in.
 * Otherwise a cookie that the server and the browser see differently would send the visitor back and forth. Calls made during the check share it.
 */
export const leaveForLogin = (section: ConsoleSection) => {
    pendingLeave ??= leaveWhenSignedOut(section).finally(() => {
        pendingLeave = null
    })
    return pendingLeave
}
