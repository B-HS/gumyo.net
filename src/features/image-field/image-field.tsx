'use client'

import { Upload } from 'lucide-react'
import { useId, useRef, type FC, type ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { BannerFrame } from '@shared/ui/banner-frame'
import { BusyButton } from '@shared/ui/busy-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { SettingsRow } from '@shared/ui/settings-row'

export type ImageFieldProps = {
    label: string
    hint?: ReactNode
    preview: ReactNode
    layout?: 'avatar' | 'banner'
    accept: string
    selectLabel: string
    removeLabel: string
    isUploading?: boolean
    uploadingLabel?: string
    isSelectDisabled: boolean
    canRemove: boolean
    onSelect: (file: File) => void
    onRemove: () => void
}

/**
 * Settings row that picks or removes one image. Both buttons are locked while `isUploading`, so a late upload cannot undo a removal.
 * After a removal the focus moves to the select button, or to the group around the buttons while `isSelectDisabled`.
 * Place it inside an `@container/settings` element.
 */
export const ImageField: FC<ImageFieldProps> = ({
    label,
    hint,
    preview,
    layout = 'avatar',
    accept,
    selectLabel,
    removeLabel,
    isUploading = false,
    uploadingLabel,
    isSelectDisabled,
    canRemove,
    onSelect,
    onRemove,
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const selectButtonRef = useRef<HTMLButtonElement>(null)
    const buttonGroupRef = useRef<HTMLDivElement>(null)
    const fieldId = useId()

    const isBanner = layout === 'banner'
    const isLocked = isSelectDisabled || isUploading
    const inputId = `${fieldId}-input`
    const labelId = `${fieldId}-label`
    const hintId = `${fieldId}-hint`
    const selectId = `${fieldId}-select`
    const removeId = `${fieldId}-remove`
    const describedBy = hint ? hintId : undefined

    const removeImage = () => {
        const focusTarget = isSelectDisabled ? buttonGroupRef.current : selectButtonRef.current
        onRemove()
        focusTarget?.focus()
    }

    return (
        <div data-slot='image-field' className='flex flex-col'>
            {isBanner ? <BannerFrame data-slot='image-field-banner'>{preview}</BannerFrame> : null}
            <SettingsRow label={label} labelId={labelId} htmlFor={inputId} description={hint} descriptionId={hintId}>
                <div className='flex min-h-8 items-center gap-3'>
                    {isBanner ? null : preview}
                    <div
                        ref={buttonGroupRef}
                        role='group'
                        tabIndex={-1}
                        aria-labelledby={labelId}
                        className='flex min-w-0 flex-wrap items-center gap-2 @3xl/settings:flex-nowrap'>
                        <FilePickerInput ref={fileInputRef} id={inputId} accept={accept} disabled={isLocked} onSelect={([file]) => onSelect(file)} />
                        <BusyButton
                            ref={selectButtonRef}
                            id={selectId}
                            type='button'
                            variant='outline'
                            isBusy={isUploading}
                            busyLabel={uploadingLabel}
                            icon={<Upload aria-hidden='true' />}
                            disabled={isSelectDisabled && !isUploading}
                            aria-labelledby={`${labelId} ${selectId}`}
                            aria-describedby={describedBy}
                            onClick={() => fileInputRef.current?.click()}>
                            {selectLabel}
                        </BusyButton>
                        <Button
                            id={removeId}
                            type='button'
                            variant='outline'
                            size='sm'
                            disabled={!canRemove || isUploading}
                            aria-labelledby={`${labelId} ${removeId}`}
                            onClick={removeImage}>
                            {removeLabel}
                        </Button>
                    </div>
                </div>
            </SettingsRow>
        </div>
    )
}
