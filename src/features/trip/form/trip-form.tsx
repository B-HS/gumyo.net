'use client'
'use no memo'

import { type PropsWithChildren, type SubmitEvent, useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { type FieldValues, FormProvider, useFormState, type UseFormReturn } from 'react-hook-form'
import type { SaveResult } from '@features/trip/form/save-changed-forms'
import { useFormScope } from '@features/trip/form/use-save-scope'
import { isApiError } from '@shared/api/api-error'
import { ERROR_MESSAGE } from '@shared/trip/constants/error-message'

export type TripFormProps<TInput extends FieldValues, TValues> = PropsWithChildren<{
    form: UseFormReturn<TInput, unknown, TValues>
    /** Name shown in the save bar when only some of the forms fail. */
    label: string
    /** Blocks saving while something the values wait for, such as an upload, is running. */
    isBlocked?: boolean
    /** Resolves with the values as they were saved, including the ids of new rows, and rejects when nothing was saved. */
    onSubmit: (values: TValues) => Promise<TInput>
}>

const toFailedResult = (error: unknown): SaveResult => {
    if (!isApiError(error)) {
        console.error(error)
        return 'failed'
    }

    return error.message === ERROR_MESSAGE.PRECONDITION_FAILED ? 'conflict' : 'failed'
}

/**
 * Form that registers itself in the surrounding `FormScope`, which draws the save button, and hands itself to the fields inside. Enter saves only this form.
 * The fields are `inert` while they are being saved, so that nothing typed in between is overwritten by the saved values.
 */
export const TripForm = <TInput extends FieldValues, TValues>({
    form,
    label,
    isBlocked = false,
    onSubmit,
    children,
}: TripFormProps<TInput, TValues>) => {
    const formRef = useRef<HTMLFormElement>(null)

    const [isSaving, setIsSaving] = useState(false)

    const id = useId()
    const scope = useFormScope()
    const { isDirty, errors } = useFormState({ control: form.control })
    const isInvalid = Object.keys(errors).length > 0

    const restoreFocus = (field: Element | null) => {
        if (field === null || document.activeElement !== document.body) return

        const name = field.getAttribute('name')
        const target = field.isConnected || !name ? field : formRef.current?.elements.namedItem(name)
        if (target instanceof HTMLElement) target.focus({ preventScroll: true })
    }

    const saveValues = async (values: TValues) => {
        const focusedField = formRef.current?.contains(document.activeElement) ? document.activeElement : null
        setIsSaving(true)

        try {
            form.reset(await onSubmit(values))
            return 'saved'
        } catch (error) {
            return toFailedResult(error)
        } finally {
            flushSync(() => setIsSaving(false))
            restoreFocus(focusedField)
        }
    }

    const submit = async () => {
        const results: SaveResult[] = []
        await form.handleSubmit(async (values) => void results.push(await saveValues(values)))()

        return results.at(0) ?? 'invalid'
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        if (event.target !== event.currentTarget) return

        event.preventDefault()
        void scope.save(id)
    }

    const submitLatest = useEffectEvent(submit)
    const registerForm = useEffectEvent(scope.register)
    const unregisterForm = useEffectEvent(scope.unregister)

    useEffect(() => {
        registerForm({
            id,
            label,
            isDirty,
            isInvalid,
            isBlocked,
            getIsDirty: () => form.control._getDirty(),
            submit: () => submitLatest(),
            reset: () => form.reset(),
        })
    }, [id, label, isDirty, isInvalid, isBlocked, form])

    useEffect(() => () => unregisterForm(id), [id])

    return (
        <FormProvider {...form}>
            <form
                ref={formRef}
                id={id}
                noValidate
                inert={isSaving}
                className='flex min-w-0 flex-col border-b border-border last-of-type:border-b-0'
                onSubmit={handleSubmit}>
                <button type='submit' hidden />
                {children}
            </form>
        </FormProvider>
    )
}
