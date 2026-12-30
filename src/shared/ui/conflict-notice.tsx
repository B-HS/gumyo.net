import { FileWarning, RotateCw, Upload } from 'lucide-react'
import { type FC, type Ref, useId } from 'react'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'

export type ConflictNoticeLabels = { title: string; description: string; reload: string; overwrite: string }

export type ConflictNoticeProps = {
    ref?: Ref<HTMLDivElement>
    labels: ConflictNoticeLabels
    isReloading: boolean
    isSaving: boolean
    /** Blocks only the overwriting, such as while there is nothing to save. */
    isOverwriteBlocked?: boolean
    onReload: () => void
    onOverwrite: () => void
}

/**
 * Tells above a form that somebody else saved first, and lets the user load what they saved or overwrite it.
 * It can hold the focus, because on a phone it is far above the save button.
 */
export const ConflictNotice: FC<ConflictNoticeProps> = ({
    ref,
    labels,
    isReloading,
    isSaving,
    isOverwriteBlocked = false,
    onReload,
    onOverwrite,
}) => {
    const titleId = useId()

    return (
        <div
            ref={ref}
            data-slot='conflict-notice'
            role='group'
            aria-labelledby={titleId}
            tabIndex={-1}
            className='shrink-0 border-b border-border bg-background p-3.5 outline-none'>
            <ActionAlert
                variant='destructive'
                icon={<FileWarning />}
                title={labels.title}
                titleId={titleId}
                description={labels.description}
                actions={
                    <>
                        <BusyButton
                            type='button'
                            variant='outline'
                            icon={<RotateCw aria-hidden='true' />}
                            isBusy={isReloading}
                            disabled={isSaving}
                            onClick={onReload}>
                            {labels.reload}
                        </BusyButton>
                        <BusyButton
                            type='button'
                            variant='destructive'
                            icon={<Upload aria-hidden='true' />}
                            isBusy={isSaving}
                            disabled={isReloading || isOverwriteBlocked}
                            onClick={onOverwrite}>
                            {labels.overwrite}
                        </BusyButton>
                    </>
                }
            />
        </div>
    )
}
