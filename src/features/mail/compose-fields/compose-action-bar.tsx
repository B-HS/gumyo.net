'use client'

import { Paperclip } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, type FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'

export type ComposeActionBarProps = {
    submitLabel: string
    isSubmitDisabled: boolean
    onAttachmentSelect: (files: File[]) => void
    statusLabel?: string
    onCancel?: () => void
}

export const ComposeActionBar: FC<ComposeActionBarProps> = ({ submitLabel, isSubmitDisabled, onAttachmentSelect, statusLabel, onCancel }) => {
    const attachmentInputRef = useRef<HTMLInputElement>(null)
    const t = useTranslations()

    const handleAttachmentClick = () => attachmentInputRef.current?.click()

    return (
        <div className='box-content flex h-sub-bar shrink-0 items-stretch border-t border-border bg-background pb-[env(safe-area-inset-bottom)]'>
            <span aria-live='polite' className='flex min-w-0 flex-1 items-center ps-4 text-2xs text-muted-foreground'>
                <span className='truncate'>{statusLabel}</span>
            </span>
            <BarIconButton label={t('mail.addAttachment')} onClick={handleAttachmentClick}>
                <Paperclip aria-hidden='true' />
            </BarIconButton>
            <FilePickerInput ref={attachmentInputRef} multiple onSelect={onAttachmentSelect} />
            {onCancel && (
                <Button type='button' variant='ghost' size='bar' className='border-s border-border' onClick={onCancel}>
                    {t('ui.cancel')}
                </Button>
            )}
            <Button type='submit' variant='signal' size='bar' className='border-s border-border' disabled={isSubmitDisabled}>
                {submitLabel}
            </Button>
        </div>
    )
}
