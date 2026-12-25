'use client'

import { Check, Pencil, X } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { FLOATING_CLASS } from '@shared/resume/constants/floating-class'
import { BusyButton } from '@shared/ui/busy-button'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

type ResumeEditControlsProps = {
    isEditing: boolean
    isStarting: boolean
    isSaving: boolean
    onStart: () => void
    onSave: () => void
    onCancel: () => void
}

const OUTLINE_CLASS = 'bg-popover hover:bg-muted'

export const ResumeEditControls: FC<ResumeEditControlsProps> = ({ isEditing, isStarting, isSaving, onStart, onSave, onCancel }) => {
    const cancelButtonRef = useFocusHandoff(
        ({ parentElement }) =>
            () =>
                parentElement?.querySelector('button'),
    )

    const mainButtonProps = isEditing
        ? { 'variant': 'signal' as const, 'icon': <Check aria-hidden='true' />, 'aria-label': '저장', 'isBusy': isSaving, 'onClick': onSave }
        : {
              'variant': 'outline' as const,
              'icon': <Pencil aria-hidden='true' />,
              'aria-label': '이력서 편집',
              'isBusy': isStarting,
              'onClick': onStart,
              'className': OUTLINE_CLASS,
          }

    return (
        <div className={cn('fixed bottom-4 left-4 z-40 flex flex-col gap-2 pointer-coarse:gap-3', FLOATING_CLASS)}>
            <BusyButton type='button' size='icon' {...mainButtonProps} />
            {isEditing ? (
                <Button
                    ref={cancelButtonRef}
                    type='button'
                    size='icon'
                    variant='outline'
                    aria-label='편집 취소'
                    disabled={isSaving}
                    className={OUTLINE_CLASS}
                    onClick={onCancel}>
                    <X aria-hidden='true' />
                </Button>
            ) : null}
        </div>
    )
}
