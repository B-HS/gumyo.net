'use client'

import { Link2, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { AttachmentBlockProps } from '@features/memo/attachment/attachment-block.type'
import { isBodyLink } from '@features/memo/body-schema/body-link'
import { formatLinkHost } from '@shared/lib/format-link-host'

const readText = (value: unknown) => (typeof value === 'string' ? value : '')

/** A page on the web with what it says about itself. Its picture stays out, because asking for it would tell the other site who reads the memo. */
export const BookmarkBlock: FC<Pick<AttachmentBlockProps, 'attributes' | 'editor' | 'deleteNode'>> = ({
    attributes: { url, title, description },
    editor,
    deleteNode,
}) => {
    const t = useTranslations('memo')

    const address = readText(url)
    if (!isBodyLink(address) || !URL.canParse(address)) return null
    const host = formatLinkHost(address)
    const name = readText(title) || host
    const text = readText(description)

    return (
        <div data-slot='bookmark-block' className='group/bookmark flex w-full max-w-xl items-stretch border border-border bg-card'>
            <a
                href={address}
                target='_blank'
                rel='noopener noreferrer nofollow'
                className='flex min-w-0 flex-1 flex-col gap-0.5 px-3 py-2 hover:bg-muted/60 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                <span className='truncate text-xs leading-5 font-medium'>{name}</span>
                {text === '' ? null : <span className='line-clamp-2 text-2xs leading-4 text-muted-foreground'>{text}</span>}
                <span className='flex min-w-0 items-center gap-1.5 text-2xs leading-4 text-muted-foreground'>
                    <Link2 aria-hidden='true' className='size-3 shrink-0' />
                    <span className='truncate'>{host}</span>
                </span>
            </a>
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
