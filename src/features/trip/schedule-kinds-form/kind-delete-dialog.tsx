'use client'

import { useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { TripFormField } from '@features/trip/form-field/trip-form-field'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { OptionSelect } from '@shared/ui/option-select'

export type KindDeleteDialogProps = {
    open: boolean
    name: string
    usage: { total: number; moved: number }
    /** Kinds that can take the schedule items. The first one is chosen at the start. */
    options: readonly { value: string; label: string }[]
    onOpenChange: (open: boolean) => void
    onConfirm: (replacementId: string | null) => void
    onCloseAutoFocus: (event: Event) => void
}

const REPLACEMENT_FIELD_ID = 'kind-replacement'

/**
 * Give it a `key` that changes with the kind, because it keeps the chosen replacement.
 */
export const KindDeleteDialog: FC<KindDeleteDialogProps> = ({ open, name, usage, options, onOpenChange, onConfirm, onCloseAutoFocus }) => {
    const [chosenId, setChosenId] = useState<string | null>(null)

    const t = useTranslations('tripEditor.kinds')
    const tUi = useTranslations('ui')
    const isUsed = usage.total > 0
    const replacement = options.find(({ value }) => value === chosenId) ?? options.at(0)

    const getDescription = () => {
        if (!isUsed) return t('deleteUnused')
        return usage.moved > 0 ? t('usedAfterReplace', { count: usage.total }) : t('deleteUsed', { count: usage.total })
    }

    const handleConfirm = () => {
        if (!isUsed) return onConfirm(null)
        if (!replacement) return false

        onConfirm(replacement.value)
    }

    return (
        <ConfirmDialog
            open={open}
            title={t('deleteTitle', { name })}
            description={getDescription()}
            cancelLabel={tUi('cancel')}
            confirmLabel={t('delete')}
            onOpenChange={onOpenChange}
            onConfirm={handleConfirm}
            onCloseAutoFocus={onCloseAutoFocus}>
            {isUsed ? (
                <TripFormField
                    htmlFor={REPLACEMENT_FIELD_ID}
                    label={t('replacement')}
                    error={replacement ? undefined : 'error.replacementKindRequired'}>
                    {(controlProps) => (
                        <OptionSelect
                            {...controlProps}
                            className='w-full'
                            placeholder={t('replacementPlaceholder')}
                            options={options}
                            value={replacement?.value ?? ''}
                            disabled={!replacement}
                            onValueChange={setChosenId}
                        />
                    )}
                </TripFormField>
            ) : null}
        </ConfirmDialog>
    )
}
