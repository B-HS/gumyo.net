'use client'

import type { FC } from 'react'
import { Controller, useFormContext } from 'react-hook-form'
import { RESUME_TITLE_MAX_LENGTH } from '@entities/japanese-resume/own-resume.schema'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { DocumentSelectField } from '@features/rirekisyo/document-form/document-select-field'
import { DocumentTextField } from '@features/rirekisyo/document-form/document-text-field'
import { FormCard } from '@features/rirekisyo/document-form/form-card'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type TitleCardProps = { placeholder: string }

const { sections, title, visibility } = RIREKISYO_MESSAGES.form
const PUBLIC_VALUE = 'public'
const PRIVATE_VALUE = 'private'
const VISIBILITY_OPTIONS = [
    { value: PUBLIC_VALUE, label: visibility.public },
    { value: PRIVATE_VALUE, label: visibility.private },
] as const

export const TitleCard: FC<TitleCardProps> = ({ placeholder }) => {
    const { control } = useFormContext<DocumentFormValues>()

    return (
        <FormCard title={sections.title}>
            <DocumentTextField name='title' label={title} placeholder={placeholder} maxLength={RESUME_TITLE_MAX_LENGTH} required />
            <Controller
                control={control}
                name='isPublic'
                render={({ field }) => (
                    <DocumentSelectField
                        label={visibility.label}
                        options={VISIBILITY_OPTIONS}
                        value={field.value ? PUBLIC_VALUE : PRIVATE_VALUE}
                        triggerRef={field.ref}
                        onChange={(value) => field.onChange(value === PUBLIC_VALUE)}
                    />
                )}
            />
        </FormCard>
    )
}
