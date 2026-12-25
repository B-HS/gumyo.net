'use client'

import { type FC, useRef } from 'react'
import { useUpdateWeatherKeyLimit } from '@entities/gumyo/weather/weather.query'
import type { OwnedWeatherKey } from '@entities/gumyo/weather/weather.schema'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { WeatherLimitForm } from '@widgets/gumyo/weather-admin/weather-limit-form.client'

export type WeatherLimitDialogProps = {
    weatherKey: Pick<OwnedWeatherKey, 'id' | 'name' | 'userEmail' | 'dailyLimit'>
    open: boolean
    onOpenChange: (open: boolean) => void
}

/** Changes how many calls a key may make in a day. A refused change keeps the input, unless the key is gone. */
export const WeatherLimitDialog: FC<WeatherLimitDialogProps> = ({ weatherKey: { id, name, userEmail, dailyLimit }, open, onOpenChange }) => {
    const inputRef = useRef<HTMLInputElement>(null)

    const { mutateAsync: updateLimit } = useUpdateWeatherKeyLimit()

    const save = async (nextLimit: number) => {
        try {
            await updateLimit({ id, dailyLimit: nextLimit })
            return true
        } catch (error) {
            return isMissing(error)
        }
    }

    return (
        <SubmitDialog
            slot='weather-limit-dialog'
            open={open}
            title='하루 한도 바꾸기'
            description={[userEmail, name].filter(Boolean).join(' · ')}
            initialFocusRef={inputRef}
            shouldSelectText
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <WeatherLimitForm
                    inputRef={inputRef}
                    dailyLimit={dailyLimit}
                    isPending={isPending}
                    onSubmit={(nextLimit) => submit(save(nextLimit))}
                />
            )}
        </SubmitDialog>
    )
}
