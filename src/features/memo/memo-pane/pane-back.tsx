'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { APP_PATH } from '@shared/memo/constants/site'
import { PageBarBack } from '@shared/ui/page-bar-back'

const PLACE_CLASS = {
    folders: 'flex shrink-0 items-stretch md:hidden',
    list: 'flex shrink-0 items-stretch min-[53rem]:hidden',
    always: 'flex shrink-0 items-stretch',
} as const satisfies Record<string, string>

type PaneBackProps = {
    /** The column that the button leads back to. Where there is room for that column beside this one, the button is gone. */
    place?: keyof typeof PLACE_CLASS
    href?: string
    label?: string
}

/** The way back at the start of the bar of a column. It leads to the folders where nothing else is said. */
export const PaneBack: FC<PaneBackProps> = ({ place = 'folders', href = APP_PATH, label }) => {
    const t = useTranslations('memo')

    return (
        <div className={PLACE_CLASS[place]}>
            <PageBarBack variant='icon' href={href} label={label ?? t('backToFolders')} linkComponent={MemoLink} />
        </div>
    )
}
