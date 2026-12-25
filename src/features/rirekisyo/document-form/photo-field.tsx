'use client'

import { type ChangeEvent, type FC, useId, useRef, useState } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import type { DocumentFormValues } from '@entities/rirekisyo/document/document-form.schema'
import { readPhotoFile } from '@shared/rirekisyo/lib/photo/read-photo-file'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { FormField } from '@shared/ui/form-field'

const { label, preview, failed } = RIREKISYO_MESSAGES.form.photo

export const PhotoField: FC = () => {
    const latestFileRef = useRef<File>(null)

    const [hasFailed, setHasFailed] = useState(false)

    const id = useId()
    const { control } = useFormContext<DocumentFormValues>()
    const {
        field: { ref, value, onChange },
    } = useController({ control, name: 'resume.photo' })

    const handleChange = async ({ target: input }: ChangeEvent<HTMLInputElement>) => {
        const [file] = input.files ?? []
        if (file === undefined) return

        latestFileRef.current = file
        const photo = await readPhotoFile(file)
        if (latestFileRef.current !== file) return

        setHasFailed(photo === null)
        if (photo === null) input.value = ''
        else onChange(photo)
    }

    return (
        <FormField label={label} htmlFor={id} error={hasFailed ? failed : undefined}>
            <Input
                ref={ref}
                id={id}
                type='file'
                accept='image/*'
                aria-invalid={hasFailed || undefined}
                aria-describedby={hasFailed ? `${id}-error` : undefined}
                onChange={(event) => void handleChange(event)}
            />
            {value === '' ? null : <img src={value} alt={preview} className='h-20 w-15 border border-border object-cover' />}
        </FormField>
    )
}
