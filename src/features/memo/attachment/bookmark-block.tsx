'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { BookmarkCard } from '@features/bookmark-card/bookmark-card'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { readText } from '@shared/memo/lib/read-text'

/** A page on the web with what it says about itself. Its picture stays out, because asking for it would tell the other site who reads the memo. */
export const BookmarkBlock: FC<Pick<AttachmentBlockProps, 'attributes' | 'editor' | 'deleteNode'>> = ({
    attributes: { url, title, description },
    editor,
    deleteNode,
}) => {
    const t = useTranslations('memo')

    const address = readText(url)
    if (!isBodyLink(address) || !URL.canParse(address)) return null
    const name = readText(title) || formatLinkHost(address)

    return (
        <div data-slot='bookmark-block' className='flex w-full items-stretch border border-border bg-card'>
            <BookmarkCard url={address} title={name} description={readText(description)} />
            {editor.isEditable ? (
                <Button
                    type='button'
                    size='icon-sm'
                    variant='ghost'
                    aria-label={t('bookmarkRemove', { name })}
                    onClick={deleteNode}
                    className='h-auto rounded-none border-0 border-s border-border print:hidden'>
                    <Trash2 aria-hidden='true' />
                </Button>
            ) : null}
        </div>
    )
}
