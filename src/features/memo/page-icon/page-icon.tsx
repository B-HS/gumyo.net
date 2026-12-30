import type { LucideIcon } from 'lucide-react'
import Image from 'next/image'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { OptionColor } from '@entities/memo/database/database.schema'
import type { MemoIcon } from '@entities/memo/page/page.schema'
import { isPageSymbol, PAGE_SYMBOLS } from '@features/memo/page-icon/page-symbol.constant'

type PageIconProps = {
    icon: MemoIcon | null
    /** Stands there for a page without an icon, or with one that this app does not know. */
    fallback?: LucideIcon
    /** Its size, as `size-4`. */
    className?: string
}

const PICTURE_PX = 128

const COLOR_CLASS = {
    gray: 'text-slate-500',
    brown: 'text-amber-800 dark:text-amber-700',
    orange: 'text-orange-500',
    yellow: 'text-amber-500',
    green: 'text-green-600',
    blue: 'text-blue-500',
    purple: 'text-purple-500',
    pink: 'text-pink-500',
    red: 'text-red-500',
} as const satisfies Record<OptionColor, string>

/** What stands before the name of a page. */
export const PageIcon: FC<PageIconProps> = ({ icon, fallback: Fallback, className = 'size-3.5' }) => {
    if (icon?.type === 'emoji')
        return (
            <span aria-hidden='true' data-slot='page-icon' className={cn('@container-[size] flex shrink-0 items-center justify-center', className)}>
                <span className='text-[88cqw] leading-none'>{icon.value}</span>
            </span>
        )
    if (icon?.type === 'picture')
        return (
            <Image
                src={icon.data}
                alt=''
                width={PICTURE_PX}
                height={PICTURE_PX}
                unoptimized
                draggable={false}
                data-slot='page-icon'
                className={cn('block shrink-0 object-cover', className)}
            />
        )
    const PageSymbol = icon !== null && isPageSymbol(icon.name) ? PAGE_SYMBOLS[icon.name] : Fallback
    if (PageSymbol === undefined) return null
    const color = icon?.type === 'symbol' && isPageSymbol(icon.name) ? icon.color : undefined
    return <PageSymbol aria-hidden='true' className={cn('block shrink-0', className, color === undefined ? undefined : COLOR_CLASS[color])} />
}
