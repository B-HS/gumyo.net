'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { BarFrame, type BarFrameProps } from '@features/memo/database-view/bar-frame'
import { ValueView } from '@features/memo/database/value-view'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { usePageName } from '@features/memo/memo-store/use-page-name'

type RowBarLinkProps = BarFrameProps & {
    page: MemoPage
    /** What the bar shows after the title, as far as there is room. */
    properties: readonly MemoProperty[]
    color: OptionColor | null
    /** Puts the words after the bar, for one that is too short to hold them. */
    isBeside?: boolean
}

/** A row as a bar over the days that it takes. */
export const RowBarLink: FC<RowBarLinkProps> = ({ page, properties, color, isBeside = false, ...bar }) => {
    const getName = usePageName()

    return (
        <BarFrame
            {...bar}
            slot='row-bar'
            toneClassName={cn(isBeside && 'border-muted-foreground bg-muted-foreground/40', color !== null && ROW_COLOR_CLASS[color])}
            linkClassName={isBeside ? undefined : 'overflow-hidden'}>
            <span className={cn('flex items-center gap-2 px-1.5', isBeside ? 'absolute inset-y-0 start-full' : 'min-w-0 overflow-hidden')}>
                <span className={cn('leading-normal font-medium group-hover/link:underline', isBeside ? 'whitespace-nowrap' : 'min-w-0 truncate')}>
                    {getName(page)}
                </span>
                {properties.map((property) => {
                    const value = readRowValue(page, property)
                    if (value === null) return null
                    return (
                        <span key={property.id} className='flex shrink-0 items-center text-muted-foreground max-md:hidden'>
                            <span className='sr-only'>{property.name}</span>
                            <ValueView property={property} value={value} />
                        </span>
                    )
                })}
            </span>
        </BarFrame>
    )
}
