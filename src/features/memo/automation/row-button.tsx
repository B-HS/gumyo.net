'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { automationsQueryOptions } from '@entities/memo/automation/automation.query'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getPressKey, useButtons } from '@features/memo/automation/buttons-context'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { BusyButton } from '@shared/ui/busy-button'

type RowButtonProps = { page: MemoPage; property: MemoProperty; isDisabled?: boolean; tabIndex?: number }

/** The button that a row has in a property. A press works on this row. */
export const RowButton: FC<RowButtonProps> = ({ page, property, isDisabled = false, tabIndex }) => {
    const { sources } = useMemoState()
    const { press, running } = useButtons()
    const databaseId = sources.get(page.sourceId ?? '')?.databaseId ?? ''
    const { data: automations } = useQuery({ ...automationsQueryOptions(databaseId), enabled: databaseId !== '' })

    const { automationId } = property.config
    if (automationId === undefined) return null

    const name = automations?.find(({ id }) => id === automationId)?.name ?? property.name
    return (
        <BusyButton
            type='button'
            variant='outline'
            size='xs'
            tabIndex={tabIndex}
            disabled={isDisabled || page.isTemplate}
            isBusy={running.has(getPressKey({ automationId, rowId: page.id }))}
            onPointerDown={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onClick={() => press({ automationId, pageId: databaseId, rowId: page.id })}
            className='max-w-full'>
            <span className='truncate leading-normal'>{name}</span>
        </BusyButton>
    )
}
