import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { translateMessage } from '@/shared/lib/message-key'
import { FieldError } from '@sharpening/core/components/field'

type TranslatedFieldErrorProps = {
    message?: string
}

export const TranslatedFieldError: FC<TranslatedFieldErrorProps> = ({ message }) => {
    const t = useTranslations()

    if (message === undefined) return null

    return <FieldError className='text-xs'>{translateMessage(t, message)}</FieldError>
}
