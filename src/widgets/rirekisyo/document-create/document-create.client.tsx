'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { isJapaneseResumeType, JAPANESE_RESUME_TYPES } from '@entities/japanese-resume/japanese-resume.schema'
import {
    createNewDocumentValues,
    documentFormSchema,
    type DocumentFormValues,
    toDocumentCreateInput,
} from '@entities/rirekisyo/document/document-form.schema'
import { useCreateDocument } from '@entities/rirekisyo/document/document.query'
import { DocumentForm } from '@features/rirekisyo/document-form/document-form'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type DocumentCreateProps = { today: Date }

const { types, create } = RIREKISYO_MESSAGES.form

/** Both types share one form, so looking at the other type keeps the input. Only the chosen type is stored. */
export const DocumentCreate: FC<DocumentCreateProps> = ({ today }) => {
    const router = useRouter()
    const form = useForm<DocumentFormValues>({ resolver: zodResolver(documentFormSchema), defaultValues: createNewDocumentValues(today) })
    const { control, setValue } = form
    const type = useWatch({ control, name: 'type' })
    const { mutateAsync, isSuccess } = useCreateDocument({ onCreated: (id) => router.push(`/resume/${id}`) })

    const handleTypeChange = (nextType: string) => {
        if (isJapaneseResumeType(nextType)) setValue('type', nextType)
    }

    const handleSubmit = async (values: DocumentFormValues) => {
        await mutateAsync(toDocumentCreateInput(values)).catch(() => null)
    }

    return (
        <Tabs value={type} onValueChange={handleTypeChange} className='gap-2 p-6'>
            <TabsList variant='fitted' className='mx-auto shrink-0 border'>
                {JAPANESE_RESUME_TYPES.map((value) => (
                    <TabsTrigger key={value} value={value}>
                        {types[value]}
                    </TabsTrigger>
                ))}
            </TabsList>
            <TabsContent value={type} tabIndex={-1}>
                <DocumentForm form={form} submitLabel={create} isDone={isSuccess} onSubmit={handleSubmit} />
            </TabsContent>
        </Tabs>
    )
}
