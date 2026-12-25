'use client'

import { type FC, type FocusEvent, type MouseEvent, useState } from 'react'
import { Save } from 'lucide-react'
import { Marker, type MarkerProps } from '@sharpening/core/components/marker'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ShortcutKbd } from '@shared/ui/shortcut-kbd'

export type SaveStatus = 'clean' | 'dirty' | 'saving' | 'saved' | 'failed' | 'conflict' | 'invalid'

export type SaveBarLabels = Record<Exclude<SaveStatus, 'clean'>, string> & {
    reset: string
    save: string
    resetTitle: string
    resetDescription: string
    resetConfirm: string
    resetCancel: string
}

export type SaveBarProps = {
    status: SaveStatus
    labels: SaveBarLabels
    savedTime?: string
    formId?: string
    hasShortcut?: boolean
    /** Blocks both buttons for a reason other than saving, such as loading the latest values. */
    isLocked?: boolean
    /** Blocks only the save button, such as while the input cannot be read. */
    isSaveBlocked?: boolean
    /** `data-slot` of the save button, for tests that look it up. */
    saveSlot?: string
    onReset?: () => void
    onSave?: () => void
    className?: string
}

const SAVE_KEY = 'S'
const SAVE_KEY_SHORTCUTS = 'Meta+S Control+S'

const STATUS_TONE = {
    dirty: 'warning',
    saving: 'neutral',
    saved: 'success',
    failed: 'destructive',
    conflict: 'destructive',
    invalid: 'destructive',
} as const satisfies Record<Exclude<SaveStatus, 'clean'>, MarkerProps['tone']>

/**
 * Save state with the reset and save buttons. Without changes both are `disabled`.
 * The button that was just used keeps the focus as `aria-disabled` until the focus leaves the bar.
 */
export const SaveBar: FC<SaveBarProps> = ({
    status,
    labels,
    savedTime,
    formId,
    hasShortcut = false,
    isLocked = false,
    isSaveBlocked = false,
    saveSlot = 'save-bar-action',
    onReset,
    onSave,
    className,
}) => {
    const [isFocusKept, setIsFocusKept] = useState(false)

    const isSaving = status === 'saving'
    const isIdle = status === 'clean' || status === 'saved'
    const isBlocked = isIdle || isLocked

    const getBlockProps = (isButtonBlocked: boolean) => ({
        disabled: isButtonBlocked && !isFocusKept,
        isBlocked: isButtonBlocked && isFocusKept,
    })

    const handleReset = () => {
        setIsFocusKept(true)
        onReset?.()
    }

    const handleSave = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
        setIsFocusKept(document.activeElement === currentTarget)
        onSave?.()
    }

    const handleBlur = ({ currentTarget, target, relatedTarget }: FocusEvent<HTMLDivElement>) => {
        if (currentTarget.contains(target) && !currentTarget.contains(relatedTarget)) setIsFocusKept(false)
    }

    return (
        <BottomBar
            className={className}
            status={
                <>
                    <div role='status' className='flex min-w-0'>
                        {status === 'clean' ? null : (
                            <Marker
                                tone={STATUS_TONE[status]}
                                label={status === 'saved' && savedTime ? `${labels.saved} ${savedTime}` : labels[status]}
                                className='min-w-0 *:last:truncate *:last:leading-normal'
                            />
                        )}
                    </div>
                    {hasShortcut && !isIdle && !isSaving ? <ShortcutKbd shortcutKey={SAVE_KEY} className='shrink-0 max-sm:hidden' /> : null}
                </>
            }
            actions={
                <div className='contents' onBlur={handleBlur}>
                    {onReset ? (
                        <ConfirmDialog
                            trigger={<BarButton type='button' label={labels.reset} {...getBlockProps(isBlocked || isSaving)} />}
                            title={labels.resetTitle}
                            description={labels.resetDescription}
                            cancelLabel={labels.resetCancel}
                            confirmLabel={labels.resetConfirm}
                            onConfirm={handleReset}
                        />
                    ) : null}
                    <BarButton
                        data-slot={saveSlot}
                        type={formId ? 'submit' : 'button'}
                        form={formId}
                        tone='signal'
                        icon={<Save />}
                        label={labels.save}
                        isBusy={isSaving}
                        {...getBlockProps(isBlocked || isSaveBlocked)}
                        aria-keyshortcuts={hasShortcut ? SAVE_KEY_SHORTCUTS : undefined}
                        onClick={handleSave}
                    />
                </div>
            }
        />
    )
}
