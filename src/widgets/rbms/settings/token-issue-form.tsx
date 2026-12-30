'use client'

import { useTranslations } from 'next-intl'
import { type FC, type RefObject, useId, useState } from 'react'
import { Input } from '@sharpening/core/components/input'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type TokenIssueFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    isPending: boolean
    onSubmit: (label: string) => void
}

const LABEL_MAX_LENGTH = 40

export const TokenIssueForm: FC<TokenIssueFormProps> = ({ inputRef, isPending, onSubmit }) => {
    const [label, setLabel] = useState('')

    const t = useTranslations('settings.tokenPanel')
    const tUi = useTranslations('ui')
    const id = useId()

    return (
        <DialogForm submitLabel={t('dialogSubmit')} cancelLabel={tUi('cancel')} canSubmit isPending={isPending} onSubmit={() => onSubmit(label)}>
            <ScrollFrame contentClassName='p-4'>
                <FormField label={t('fieldLabel')} htmlFor={id} hint={t('fieldDescription')}>
                    <Input
                        ref={inputRef}
                        id={id}
                        autoComplete='off'
                        maxLength={LABEL_MAX_LENGTH}
                        value={label}
                        aria-describedby={`${id}-hint`}
                        onChange={({ target }) => setLabel(target.value)}
                    />
                </FormField>
            </ScrollFrame>
        </DialogForm>
    )
}
