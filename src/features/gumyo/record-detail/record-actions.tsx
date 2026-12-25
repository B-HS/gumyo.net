'use client'

import { useId, type FC } from 'react'
import { BusyButton } from '@shared/ui/busy-button'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'

export type RecordAction = {
    id: string
    label: string
    description?: string
    buttonLabel: string
    /** Only for an action that cannot be undone. */
    isDestructive?: boolean
    isBusy?: boolean
    isDisabled?: boolean
    onAction: () => void
}
export type RecordActionsProps = { items: readonly RecordAction[]; title?: string }

export const RecordActions: FC<RecordActionsProps> = ({ items, title = '주의가 필요한 작업' }) => {
    const baseId = useId()

    return (
        <Section title={title} variant='rail' className='bg-sidebar'>
            <RowList label={title} hasClosingLine={false} listClassName='bg-sidebar'>
                {items.map(({ id, label, description, buttonLabel, isDestructive = false, isBusy = false, isDisabled = false, onAction }) => (
                    <ListRow
                        key={id}
                        linkTitle={description ? `${label} · ${description}` : label}
                        title={
                            <span id={`${baseId}-${id}`}>
                                {label}
                                {description ? <span className='ms-2 text-2xs font-normal text-muted-foreground'>{description}</span> : null}
                            </span>
                        }
                        action={
                            <div className='ms-3.5 flex min-w-20 border-s border-border'>
                                <BusyButton
                                    type='button'
                                    variant={isDestructive ? 'destructive' : 'ghost'}
                                    size='bar-sm'
                                    isBusy={isBusy}
                                    disabled={isDisabled}
                                    aria-describedby={`${baseId}-${id}`}
                                    className='flex-1'
                                    onClick={onAction}>
                                    {buttonLabel}
                                </BusyButton>
                            </div>
                        }
                    />
                ))}
            </RowList>
        </Section>
    )
}
