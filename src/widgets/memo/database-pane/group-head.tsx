'use client'

import { ChevronRight, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoGroupKey } from '@entities/memo/database/database.schema'
import type { ViewGrouping } from '@entities/memo/database/view-rows'
import { GroupLabel } from '@features/memo/database-view/group-label'
import { useGroupName } from '@features/memo/database-view/use-group-name'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type GroupHeadProps = {
    groupKey: MemoGroupKey
    view: ViewGrouping
    count: number
    isOpen: boolean
    onToggle: () => void
    /** `null` when nobody can put a row into the group. */
    onCreate: (() => void) | null
}

/** The line above the rows of a group. A press folds them away. */
export const GroupHead: FC<GroupHeadProps> = ({ groupKey, view, count, isOpen, onToggle, onCreate }) => {
    const t = useTranslations('memo')
    const getGroupName = useGroupName()
    const name = getGroupName(groupKey, view)

    return (
        <div className='sticky start-0 flex h-9 w-full shrink-0 items-stretch border-b border-border bg-muted/35'>
            <button
                type='button'
                aria-expanded={isOpen}
                aria-label={t('database.groupFold', { name })}
                onClick={onToggle}
                className='flex min-w-0 items-center gap-2 px-3 text-start transition-colors outline-none hover:bg-muted/60 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                <ChevronRight
                    aria-hidden='true'
                    className={cn(
                        'size-3.5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
                        isOpen && 'rotate-90',
                    )}
                />
                <GroupLabel groupKey={groupKey} view={view} />
                <span className='font-mono text-2xs text-muted-foreground tabular-nums'>{count}</span>
            </button>
            {onCreate === null ? null : (
                <BarIconButton line='none' label={t('database.groupAdd', { name })} onClick={onCreate}>
                    <Plus aria-hidden='true' />
                </BarIconButton>
            )}
        </div>
    )
}
