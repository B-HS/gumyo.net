'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { MemoTime } from '@features/memo/memo-time/memo-time'

type PageTimesProps = { page: MemoPage; today: string }

/** When a memo was last edited. A press shows when it was made. */
export const PageTimes: FC<PageTimesProps> = ({ page, today }) => {
    const [isMade, setIsMade] = useState(false)

    const t = useTranslations('memo')

    return (
        <button
            type='button'
            title={t('timeSwitch')}
            onClick={() => setIsMade(!isMade)}
            className='flex min-w-0 items-center gap-1.5 truncate text-2xs leading-normal text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring'>
            {t(isMade ? 'made' : 'lastEdited')}
            <MemoTime value={isMade ? page.createdAt : page.updatedAt} today={today} isWhole={isMade} />
        </button>
    )
}
