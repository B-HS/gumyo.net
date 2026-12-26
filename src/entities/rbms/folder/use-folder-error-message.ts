'use client'

import { useTranslations } from 'next-intl'
import { FOLDER_ERROR_CODE, FOLDER_LIMIT } from '@entities/rbms/folder/folder.schema'
import { isApiError } from '@shared/api/api-error'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'

/** Returns a function that turns a failed folder request into a sentence. These say more than the common ones, such as the limits. */
export const useFolderErrorMessage = () => {
    const t = useTranslations('pages.folder.error')
    const getErrorMessage = useMutationErrorMessage()

    return (error: unknown) => {
        const code = isApiError(error) ? error.code : null
        if (code === FOLDER_ERROR_CODE.NOT_FOUND) return t('notFound')
        if (code === FOLDER_ERROR_CODE.NAME_TAKEN) return t('nameTaken')
        if (code === 'RATE_LIMITED') return t('rateLimited')
        if (code === FOLDER_ERROR_CODE.LIMIT_EXCEEDED) {
            const { FOLDERS_PER_USER: folders, ITEMS_PER_FOLDER: itemsPerFolder, ITEMS_PER_USER: itemsPerUser } = FOLDER_LIMIT
            return t('limitExceeded', { folders, itemsPerFolder, itemsPerUser })
        }
        return getErrorMessage(error)
    }
}
