'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { type BookmarkAttributes, readBookmark } from '@features/memo/attachment/read-bookmark'
import { isMemoLink, toBodyLink } from '@features/memo/body-schema/body-link'
import { NameDialog } from '@features/name-dialog/name-dialog'

type BookmarkDialogProps = { onInsert: (bookmark: BookmarkAttributes) => void; onOpenChange: (isOpen: boolean) => void }

const WEB_ADDRESS = /^https?:/

/** Asks for the address of a page to keep. */
export const BookmarkDialog: FC<BookmarkDialogProps> = ({ onInsert, onOpenChange }) => {
    const [isInvalid, setIsInvalid] = useState(false)

    const t = useTranslations('memo')

    const handleSubmit = async (text: string) => {
        const url = toBodyLink(text, window.location.origin)
        if (url === null || isMemoLink(url) || !WEB_ADDRESS.test(url)) {
            setIsInvalid(true)
            return false
        }
        onInsert(await readBookmark(url))
        return true
    }

    return (
        <NameDialog
            open
            title={t('blockName.bookmark')}
            description={t('bookmarkDescription')}
            label={t('linkAddress')}
            placeholder='https://'
            error={isInvalid ? t('linkInvalid') : undefined}
            submitLabel={t('linkApply')}
            cancelLabel={t('cancel')}
            onSubmit={handleSubmit}
            onNameChange={() => setIsInvalid(false)}
            onOpenChange={onOpenChange}
            onCloseAutoFocus={(event) => event.preventDefault()}
        />
    )
}
