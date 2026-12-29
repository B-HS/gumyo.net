'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoGroupKey } from '@entities/memo/database/database.schema'
import type { ViewGrouping } from '@entities/memo/database/view-rows'
import { OptionChip } from '@features/memo/database/option-chip'
import { useGroupName } from '@features/memo/database-view/use-group-name'

type GroupLabelProps = { groupKey: MemoGroupKey; view: ViewGrouping; className?: string }

/** The name of a group, as a chip when it is an option. */
export const GroupLabel: FC<GroupLabelProps> = ({ groupKey, view, className }) => {
    const getGroupName = useGroupName()
    const option = view.property.options.find(({ id }) => id === groupKey)

    if (option !== undefined) return <OptionChip option={option} className={cn('shrink', className)} />
    return <span className={cn('min-w-0 truncate text-xs leading-normal font-medium', className)}>{getGroupName(groupKey, view)}</span>
}
