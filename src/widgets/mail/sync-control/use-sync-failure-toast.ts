'use client'

import { toast } from 'sonner'
import { isRetryLaterError } from '@shared/api/api-error'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'

/**
 * Returns a function that reports failed syncs. When the hub refused for a while, the toast also says why and how long to wait.
 * The function takes the title and the values that the requests rejected with.
 */
export const useSyncFailureToast = () => {
    const getMailErrorMessage = useMailErrorMessage()

    return (title: string, errors: readonly unknown[]) => {
        const refusal = errors.find(isRetryLaterError)
        if (refusal === undefined) toast.error(title)
        else toast.error(title, { description: getMailErrorMessage(refusal) })
    }
}
