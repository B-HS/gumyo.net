import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { LampStrip } from '@features/rbms/lamp/lamp-strip'
import { Link } from '@shared/i18n/navigation'
import type { AssistGrade, ClearLamp } from '@shared/rbms/constants/clear-lamp'
import { LIST_ROW_LINK_CLASS, LIST_ROW_SLOT_CLASS } from '@shared/ui/list-row-link.constant'

export type LampRowProps = {
    href: string
    title: string
    description?: ReactNode
    /** Keeps the place of the lamp empty when it is `null`. */
    lamp: ClearLamp | null
    assistGrade?: AssistGrade
    leading?: ReactNode
    trailing?: ReactNode
}

/** Row of a `RowList` that starts with a lamp and opens `href` wherever it is pressed. Links in the other slots stay pressable. */
export const LampRow: FC<LampRowProps> = ({ href, title, description, lamp, assistGrade, leading, trailing }) => (
    <li
        data-slot='lamp-row'
        className='relative flex min-h-14 items-stretch border-b border-border transition-colors duration-150 ease-standard hover:bg-muted/45'>
        {lamp === null ? <span aria-hidden='true' className='w-1.25 shrink-0' /> : <LampStrip lamp={lamp} assistGrade={assistGrade} />}
        <div className='flex min-w-0 flex-1 items-center gap-3 px-3 py-1.5'>
            {leading ? <div className={cn('flex shrink-0 items-center', LIST_ROW_SLOT_CLASS)}>{leading}</div> : null}
            <div className='flex min-w-0 flex-1 flex-col items-start gap-0.5'>
                <Link
                    href={href}
                    prefetch={false}
                    title={title}
                    className={cn('block max-w-full truncate text-xs leading-normal font-medium text-foreground', LIST_ROW_LINK_CLASS)}>
                    {title}
                </Link>
                {description ? (
                    <div className={cn('max-w-full truncate text-2xs leading-normal text-muted-foreground', LIST_ROW_SLOT_CLASS)}>{description}</div>
                ) : null}
            </div>
            {trailing ? <div className={cn('flex shrink-0 flex-col items-end gap-0.5', LIST_ROW_SLOT_CLASS)}>{trailing}</div> : null}
        </div>
    </li>
)
