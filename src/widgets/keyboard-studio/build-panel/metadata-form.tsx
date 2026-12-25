'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useId, type FC } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import type { KleMetadata } from '@entities/keyboard-studio/kle/types'
import { FormField } from '@shared/ui/form-field'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

export type MetadataFormProps = {
    meta: KleMetadata
    onSave: (meta: KleMetadata) => void
}

const metadataFormSchema = z.object({ name: z.string(), author: z.string(), notes: z.string() })

export const MetadataForm: FC<MetadataFormProps> = ({ meta, onSave }) => {
    const formId = useId()
    const { register, handleSubmit, formState } = useForm({
        resolver: zodResolver(metadataFormSchema),
        values: { name: meta.name, author: meta.author, notes: meta.notes },
    })

    const nameId = `${formId}-name`
    const authorId = `${formId}-author`
    const notesId = `${formId}-notes`

    return (
        <form
            data-slot='metadata-form'
            noValidate
            className='flex flex-col gap-3'
            onSubmit={handleSubmit((values) => onSave({ ...meta, ...values }))}>
            <div className='grid gap-3 sm:grid-cols-2'>
                <FormField label='Name' htmlFor={nameId}>
                    <Input id={nameId} placeholder='My keyboard' autoComplete='off' onKeyDown={preventComposingEnter} {...register('name')} />
                </FormField>
                <FormField label='Author' htmlFor={authorId}>
                    <Input id={authorId} placeholder='Your name' autoComplete='off' onKeyDown={preventComposingEnter} {...register('author')} />
                </FormField>
            </div>
            <FormField label='Notes' htmlFor={notesId}>
                <Textarea id={notesId} placeholder='Build notes, firmware, plate material…' rows={3} {...register('notes')} />
            </FormField>
            <Button type='submit' variant='outline' size='sm' disabled={!formState.isDirty} className='self-end'>
                Save metadata
            </Button>
        </form>
    )
}
