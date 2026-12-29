'use client'

import Image from 'next/image'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoCard, MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { ValueView } from '@features/memo/database/value-view'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoFile } from '@features/memo/memo-store/use-memo-file'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'

type RowCardProps = {
    page: MemoPage
    href: string
    /** The properties below the title, those without a value are left out. */
    properties: readonly MemoProperty[]
    card: MemoCard | undefined
    color: OptionColor | null
    isOpened: boolean
}

const PICTURE_PX = 320
const PICTURE_CLASS = { small: 'h-24', medium: 'h-32', large: 'h-44' } as const satisfies Record<MemoCard['size'], string>

/** The first picture among the files of a row. Nothing is read before the card is on the screen. */
const CardPicture: FC<{ page: MemoPage; card: MemoCard }> = ({ page, card }) => {
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const value = page.values[card.propertyId ?? '']
    const fileId = value !== undefined && 'files' in value ? value.files[0] : undefined
    const { info, thumbnail, url } = useMemoFile(fileId ?? '', fileId !== undefined && hasBeenSeen)
    const source = card.size === 'large' && info?.kind === 'image' ? (url ?? thumbnail) : (thumbnail ?? url)

    if (fileId === undefined) return null
    return (
        <span ref={ref} className={cn('block shrink-0 overflow-hidden border-b border-border bg-muted/30', PICTURE_CLASS[card.size])}>
            {source === null || (info !== null && info.kind !== 'image' && thumbnail === null) ? null : (
                <Image
                    src={source}
                    alt=''
                    width={PICTURE_PX}
                    height={PICTURE_PX}
                    unoptimized
                    draggable={false}
                    className={cn('size-full', card.isFitted ? 'object-contain' : 'object-cover')}
                />
            )}
        </span>
    )
}

/** A row as a card, for boards and galleries. A press opens the row. */
export const RowCard: FC<RowCardProps> = ({ page, href, properties, card, color, isOpened }) => {
    const getName = usePageName()
    const values = properties.flatMap((property) => {
        const value = readRowValue(page, property)
        return value === null ? [] : [{ property, value }]
    })

    return (
        <MemoLink
            href={href}
            draggable={false}
            aria-current={isOpened ? 'true' : undefined}
            className={cn(
                'flex min-w-0 flex-1 flex-col border border-border bg-card text-xs transition-colors outline-none [-webkit-touch-callout:none] hover:border-foreground/40 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring',
                color !== null && ROW_COLOR_CLASS[color],
                isOpened && 'border-foreground hover:border-foreground',
            )}>
            {card?.picture === 'property' ? <CardPicture page={page} card={card} /> : null}
            <span className='flex min-w-0 flex-col gap-1.5 px-2.5 py-2'>
                <span className={cn('leading-normal font-medium wrap-anywhere', page.title === '' && 'text-muted-foreground')}>{getName(page)}</span>
                {values.map(({ property, value }) => (
                    <span key={property.id} className='flex min-w-0 items-center gap-1.5 text-2xs text-muted-foreground'>
                        <span className='sr-only'>{property.name}</span>
                        <ValueView property={property} value={value} isWrapped />
                        {property.type === 'checkbox' ? <span aria-hidden='true'>{property.name}</span> : null}
                    </span>
                ))}
            </span>
        </MemoLink>
    )
}
