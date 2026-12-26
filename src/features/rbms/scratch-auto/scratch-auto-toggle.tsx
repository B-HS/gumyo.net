'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Switch } from '@sharpening/core/components/switch'
import { cn } from '@sharpening/core/lib/cn'

export type ScratchAutoToggleProps = {
    isIncluded: boolean
    onIncludedChange: (isIncluded: boolean) => void
    /** `filter` is a cell of `FilterBar`, `section` the `end` of `Section`. */
    placement?: 'filter' | 'section'
}

const PLACEMENT_CLASS = { filter: 'border-e', section: 'border-s' } as const

export const ScratchAutoToggle: FC<ScratchAutoToggleProps> = ({ isIncluded, onIncludedChange, placement = 'filter' }) => {
    const t = useTranslations('pages.scratchAuto')
    const id = useId()

    return (
        <div className={cn('flex h-full shrink-0 items-center gap-2 border-border px-3', PLACEMENT_CLASS[placement])}>
            <Switch id={id} checked={isIncluded} onCheckedChange={onIncludedChange} />
            <label htmlFor={id} className='cursor-pointer text-2xs font-medium whitespace-nowrap'>
                {t('toggle')}
            </label>
        </div>
    )
}
