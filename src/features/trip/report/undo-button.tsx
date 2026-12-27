'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { BusyButton } from '@shared/ui/busy-button'
import { listNearControls } from '@shared/ui/list-near-controls'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type UndoButtonProps = {
    /** What is brought back. */
    target: string
    isBusy: boolean
    /** Another row is being undone. */
    isLocked: boolean
    onUndo: () => void
}

const BUTTON_SELECTOR = '[data-slot=undo-button]'

/** Undoes the decision of a row, which then leaves the list. The keyboard focus moves to the nearest row, or to the section around the list. */
export const UndoButton: FC<UndoButtonProps> = ({ target, isBusy, isLocked, onUndo }) => {
    const t = useTranslations('community.admin')
    const actionRef = useFocusHandoff((leaving) => {
        const button = leaving.querySelector<HTMLElement>(BUTTON_SELECTOR)
        const nearButtons = button ? listNearControls(button, BUTTON_SELECTOR) : []
        const section = leaving.closest('section')
        return () => nearButtons.find(({ isConnected }) => isConnected) ?? section
    })

    return (
        <div ref={actionRef} className='flex items-center px-3.5'>
            <BusyButton
                type='button'
                variant='outline'
                data-slot='undo-button'
                isBusy={isBusy}
                disabled={isLocked}
                aria-label={`${t('undo')}: ${target}`}
                onClick={onUndo}>
                {t('undo')}
            </BusyButton>
        </div>
    )
}
