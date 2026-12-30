'use client'

import { useTranslations } from 'next-intl'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { getFolderLabelKey } from '@features/mail/folder-label/folder-label'

/** Gives what names a folder on the screen: a translated name, or its own when the user made it. */
export const useFolderName = () => {
    const t = useTranslations('mail')

    return (folder: MailboxFolder) => {
        const labelKey = getFolderLabelKey(folder)
        return labelKey ? t(labelKey) : folder.name
    }
}
