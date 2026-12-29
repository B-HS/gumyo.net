'use client'

import { Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getRole } from '@entities/memo/access/page-rights'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { listWayUp } from '@entities/memo/page/page-tree'
import { useAccessText } from '@features/memo/access/use-access-text'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

/** Says above a page whose it is, or that others see it too. A press shows who they are. */
export const ShareNotice: FC<{ page: MemoPage; onOpen: () => void }> = ({ page, onOpen }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { describeRole } = useAccessText()

    const { share } = page
    const sharedAt = share === null ? listWayUp(pages, page.id).find(({ isShared }) => isShared) : undefined
    if (share === null && sharedAt === undefined) return null

    const text = share === null ? t(sharedAt?.id === page.id ? 'share.isShared' : 'share.isSharedAbove') : t('share.isOf', { name: share.owner.name })

    return (
        <p data-slot='share-notice' className='flex min-w-0 items-center gap-1.5 text-2xs leading-4 text-muted-foreground print:hidden'>
            <Users aria-hidden='true' className='size-3.5 shrink-0' />
            <button
                type='button'
                onClick={onOpen}
                className='min-w-0 truncate underline underline-offset-2 outline-none hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring'>
                {text}
            </button>
            {share === null ? null : <span className='shrink-0'>{describeRole(getRole(page))}</span>}
        </p>
    )
}
