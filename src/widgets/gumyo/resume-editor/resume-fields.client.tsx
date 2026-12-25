'use client'

import { type FC, type ReactNode, useId } from 'react'
import { type Control, useController } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { EditorSection } from '@features/gumyo/editor-detail/editor-section'
import { FormField } from '@shared/ui/form-field'
import { SwitchField } from '@shared/ui/switch-field'
import type { ResumeFormValues } from '@widgets/gumyo/resume-editor/resume-form.schema'

type ResumeFieldsProps = {
    control: Control<ResumeFormValues>
    isLocked: boolean
    /** Fields above the title. */
    lead?: ReactNode
}

export const ResumeFields: FC<ResumeFieldsProps> = ({ control, isLocked, lead }) => {
    const titleId = useId()
    const visibilityId = useId()
    const {
        field: { ref, name, value, onChange, onBlur },
        fieldState,
    } = useController({ control, name: 'title' })
    const visibility = useController({ control, name: 'isPublic' })

    const titleError = fieldState.error?.message

    return (
        <EditorSection title='기본 정보'>
            {lead}
            <FormField label='제목' htmlFor={titleId} error={titleError}>
                <Input
                    ref={ref}
                    id={titleId}
                    name={name}
                    value={value}
                    readOnly={isLocked}
                    autoComplete='off'
                    aria-invalid={titleError ? true : undefined}
                    aria-describedby={titleError ? `${titleId}-error` : undefined}
                    onChange={onChange}
                    onBlur={onBlur}
                />
            </FormField>
            <SwitchField
                id={visibilityId}
                label='공개'
                description='이력서 사이트에 표시되는 이력서는 공개 여부와 따로 정해집니다.'
                checked={visibility.field.value}
                disabled={isLocked}
                onCheckedChange={visibility.field.onChange}
            />
        </EditorSection>
    )
}
