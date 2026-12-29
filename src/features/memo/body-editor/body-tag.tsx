'use client'

import { Hash, Type } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { createListHref, createTagView } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'

type BodyTagProps = {
    name: string
    /** Missing where the text cannot be changed. */
    onTextRequest?: () => void
}

/** A tag in the text. A press offers its memos, or to make it words again. */
export const BodyTag: FC<BodyTagProps> = ({ name, onTextRequest }) => {
    const t = useTranslations('memo')
    const showItem = { key: 'show', label: t('tagShow'), icon: <Hash />, href: createListHref(createTagView(name)) }

    return (
        <ActionMenu
            align='start'
            linkComponent={MemoLink}
            trigger={
                <button
                    type='button'
                    className='rounded-[var(--sp-radius-control)] bg-muted px-1 text-start text-xs text-foreground outline-none hover:bg-foreground/12 focus-visible:ring-1 focus-visible:ring-ring'>
                    #{name}
                </button>
            }
            items={
                onTextRequest === undefined ? [showItem] : [showItem, { key: 'text', label: t('tagToText'), icon: <Type />, onSelect: onTextRequest }]
            }
        />
    )
}
