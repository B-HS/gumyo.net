'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { fileApi } from '@entities/memo/file/file.api'
import { isMemoLink, toBodyLink } from '@features/memo/body-schema/body-link'
import { NameDialog } from '@features/name-dialog/name-dialog'

export type BookmarkAttributes = { url: string; title: string | null; description: string | null }

type BookmarkDialogProps = { onInsert: (bookmark: BookmarkAttributes) => void; onOpenChange: (isOpen: boolean) => void }

const WEB_ADDRESS = /^https?:/

/** What the page says about itself. Without a connection the bookmark has only its address. */
const readBookmark = async (url: string): Promise<BookmarkAttributes> => {
    try {
        const { title, description } = await fileApi.previewLink(url)
        return { url, title, description }
    } catch {
        return { url, title: null, description: null }
    }
}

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
