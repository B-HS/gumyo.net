import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoCard, MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { RowButton } from '@features/memo/automation/row-button'
import { ValueView } from '@features/memo/database/value-view'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { CardPicture } from '@widgets/memo/database-pane/card-picture'

type RowCardProps = {
    page: MemoPage
    href: string
    /** The properties below the title, those without a value are left out. */
    properties: readonly MemoProperty[]
    card: MemoCard | undefined
    color: OptionColor | null
    isOpened: boolean
    isReadOnly: boolean
}

/** A row as a card, for boards and galleries. A press opens the row, except on one of its buttons. */
export const RowCard: FC<RowCardProps> = ({ page, href, properties, card, color, isOpened, isReadOnly }) => {
    const getName = usePageName()
    const values = properties.flatMap((property) => {
        const value = readRowValue(page, property)
        return value === null ? [] : [{ property, value }]
    })
    const buttons = properties.filter(({ type }) => type === 'button')

    return (
        <div
            className={cn(
                'relative flex min-w-0 flex-1 flex-col border border-border bg-card text-xs transition-colors has-[a:hover]:border-foreground/40 has-[a:focus-visible]:border-ring has-[a:focus-visible]:ring-1 has-[a:focus-visible]:ring-ring',
                color !== null && ROW_COLOR_CLASS[color],
                isOpened && 'border-foreground has-[a:hover]:border-foreground',
            )}>
            {card === undefined || card.picture === 'none' ? null : <CardPicture page={page} card={card} />}
            <div className='flex min-w-0 flex-col gap-1.5 px-2.5 py-2'>
                <MemoLink
                    href={href}
                    draggable={false}
                    aria-current={isOpened ? 'true' : undefined}
                    className={cn(
                        'leading-normal font-medium outline-none wrap-anywhere [-webkit-touch-callout:none] after:absolute after:inset-0',
                        page.title === '' && 'text-muted-foreground',
                    )}>
                    {getName(page)}
                </MemoLink>
                {values.map(({ property, value }) => (
                    <span key={property.id} className='flex min-w-0 items-center gap-1.5 text-2xs text-muted-foreground'>
                        <span className='sr-only'>{property.name}</span>
                        <ValueView property={property} value={value} isWrapped />
                        {property.type === 'checkbox' ? <span aria-hidden='true'>{property.name}</span> : null}
                    </span>
                ))}
                {buttons.length === 0 ? null : (
                    <div className='relative z-10 flex min-w-0 flex-wrap gap-1 self-start'>
                        {buttons.map((property) => (
                            <RowButton key={property.id} page={page} property={property} isDisabled={isReadOnly} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
