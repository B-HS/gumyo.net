'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { type FC, type RefObject, useId } from 'react'
import { useController, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Input } from '@sharpening/core/components/input'
import { MAX_DAILY_LIMIT, weatherKeyLimitSchema } from '@entities/gumyo/weather/weather.schema'
import { DialogForm } from '@shared/ui/dialog-form'
import { formatCount } from '@shared/ui/format-count'
import { FormField } from '@shared/ui/form-field'
import { joinIds } from '@shared/ui/join-ids'

export type WeatherLimitFormProps = {
    inputRef: RefObject<HTMLInputElement | null>
    dailyLimit: number
    isPending: boolean
    onSubmit: (dailyLimit: number) => void
}

const limitFormSchema = z.object({
    dailyLimit: z
        .string()
        .transform((text) => Number(text.replaceAll(',', '')))
        .pipe(weatherKeyLimitSchema.shape.dailyLimit),
})

export const WeatherLimitForm: FC<WeatherLimitFormProps> = ({ inputRef, dailyLimit, isPending, onSubmit }) => {
    const id = useId()
    const { control, handleSubmit } = useForm<z.input<typeof limitFormSchema>, unknown, z.output<typeof limitFormSchema>>({
        resolver: zodResolver(limitFormSchema),
        defaultValues: { dailyLimit: dailyLimit.toString() },
        shouldFocusError: false,
    })
    const {
        field,
        fieldState: { error },
    } = useController({ control, name: 'dailyLimit' })

    const handleFormSubmit = () =>
        handleSubmit(
            (values) => onSubmit(values.dailyLimit),
            () => inputRef.current?.focus(),
        )()

    return (
        <DialogForm
            submitLabel='저장'
            cancelLabel='취소'
            busyLabel='저장하는 중'
            canSubmit
            isPending={isPending}
            onSubmit={() => void handleFormSubmit()}>
            <div className='p-4'>
                <FormField label='하루 한도' htmlFor={id} hint={`1~${formatCount(MAX_DAILY_LIMIT)}`} error={error?.message}>
                    <Input
                        ref={inputRef}
                        id={id}
                        name={field.name}
                        inputMode='numeric'
                        autoComplete='off'
                        value={field.value}
                        disabled={isPending}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={joinIds(`${id}-hint`, Boolean(error) && `${id}-error`)}
                        onBlur={field.onBlur}
                        onChange={field.onChange}
                        className='font-mono tabular-nums'
                    />
                </FormField>
            </div>
        </DialogForm>
    )
}
