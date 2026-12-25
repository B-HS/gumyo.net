'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { FieldError } from '@sharpening/core/components/field'
import { translateMessage } from '@shared/trip/lib/message-key'

export type TripFieldErrorProps = {
    id?: string
    message?: string
}

export const TripFieldError: FC<TripFieldErrorProps> = ({ id, message }) => {
    const t = useTranslations()

    if (!message) return null

    return <FieldError id={id}>{translateMessage(t, message)}</FieldError>
}
