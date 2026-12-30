'use client'

import { ChevronsUpDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getListOrder, sortPages } from '@entities/memo/page/page-order'
import { findFolderOf, listSiblings } from '@entities/memo/page/page-tree'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type SiblingMenuProps = { page: MemoPage; view: MemoListView }

const SHOWN_LIMIT = 60

/** The other memos of the same folder, behind the name of the one that is open. */
export const SiblingMenu: FC<SiblingMenuProps> = ({ page, view }) => {
    const t = useTranslations('memo')
    const { pages, settings } = useMemoState()
    const getName = usePageName()

    const siblings = sortPages(listSiblings(pages, page), getListOrder(findFolderOf(pages, page), settings).sort, getName)
    if (siblings.length < 2) return null

    const index = siblings.indexOf(page)
    const start = Math.max(0, Math.min(index - SHOWN_LIMIT / 2, siblings.length - SHOWN_LIMIT))

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <BarIconButton label={t('siblings')} line='none' className='-ms-2 h-full w-7 shrink-0'>
                    <ChevronsUpDown aria-hidden='true' className='size-3.5' />
                </BarIconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='start' className='flex max-h-80 w-64 flex-col p-0'>
                <ScrollFrame contentClassName='p-1'>
                    <DropdownMenuLabel>{t('siblings')}</DropdownMenuLabel>
                    {siblings.slice(start, start + SHOWN_LIMIT).map((sibling) => (
                        <DropdownMenuItem key={sibling.id} asChild className={cn(sibling === page && 'bg-foreground/8 font-medium')}>
                            <MemoLink href={createPageHref(sibling.id, view)} aria-current={sibling === page ? 'page' : undefined}>
                                <span className='min-w-0 truncate leading-normal'>{getName(sibling)}</span>
                            </MemoLink>
                        </DropdownMenuItem>
                    ))}
                </ScrollFrame>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
