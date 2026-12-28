'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type RefObject, useId } from 'react'
import { type FieldErrors, useController, useForm } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { DialogForm } from '@shared/ui/dialog-form'
import { formatCount } from '@shared/ui/format-count'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'
import {
    type ApiLimitFormInput,
    type ApiLimitFormValues,
    createApiLimitFormSchema,
    MIN_API_LIMIT,
} from '@widgets/gumyo/api-limit-list/api-limit-form.schema'
import { ApiLimitUserField } from '@widgets/gumyo/api-limit-list/api-limit-user-field.client'

export type ApiLimitFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    userRef: RefObject<HTMLButtonElement | null>
    /** Whether the user is chosen here. */
    needsUser: boolean
    perMinute: number
    maxPerMinute: number
    isPending: boolean
    onSubmit: (values: ApiLimitFormValues) => void
}

export const ApiLimitForm: FC<ApiLimitFormProps> = ({ inputRef, userRef, needsUser, perMinute, maxPerMinute, isPending, onSubmit }) => {
    const id = useId()
    const { control, handleSubmit } = useForm<ApiLimitFormInput, unknown, ApiLimitFormValues>({
        resolver: zodResolver(createApiLimitFormSchema(maxPerMinute, needsUser)),
        defaultValues: { userId: '', perMinute: perMinute.toString() },
        shouldFocusError: false,
    })
    const { field: user, fieldState: userState } = useController({ control, name: 'userId' })
    const { field: limit, fieldState: limitState } = useController({ control, name: 'perMinute' })

    const limitId = `${id}-limit`
    const limitError = limitState.error?.message

    const handleInvalid = (errors: FieldErrors<ApiLimitFormInput>) => (errors.userId ? userRef.current : inputRef.current)?.focus()

    return (
        <DialogForm
            submitLabel='저장'
            cancelLabel='취소'
            busyLabel='저장하는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleSubmit(onSubmit, handleInvalid)()}>
            <div className='flex flex-col gap-4 p-4'>
                {needsUser ? (
                    <ApiLimitUserField
                        id={`${id}-user`}
                        ref={userRef}
                        value={user.value}
                        error={userState.error?.message}
                        disabled={isPending}
                        onChange={user.onChange}
                    />
                ) : null}
                <FormField
                    label='1분에 받을 요청'
                    htmlFor={limitId}
                    labelAside='회'
                    hint={`${MIN_API_LIMIT}~${formatCount(maxPerMinute)}. 다음 요청부터 적용됩니다.`}
                    error={limitError}>
                    <Input
                        ref={inputRef}
                        id={limitId}
                        name={limit.name}
                        inputMode='numeric'
                        autoComplete='off'
                        value={limit.value}
                        disabled={isPending}
                        aria-invalid={limitError ? true : undefined}
                        aria-describedby={joinIds(`${limitId}-hint`, Boolean(limitError) && `${limitId}-error`)}
                        onBlur={limit.onBlur}
                        onChange={limit.onChange}
                        className='font-mono tabular-nums'
                    />
                </FormField>
            </div>
        </DialogForm>
    )
}
