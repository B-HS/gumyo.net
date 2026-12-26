'use client'

import { TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { readAiFailure } from '@entities/rbms/ai/ai.schema'
import { isApiError } from '@shared/api/api-error'
import { Link } from '@shared/i18n/navigation'
import { AI_SETTINGS_PATH } from '@shared/rbms/constants/route'
import { useApiErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { ActionAlert } from '@shared/ui/action-alert'

export type AiFailureNoticeProps = { error: unknown }

const MODEL_UNAVAILABLE_CODE = 'AI_MODEL_UNAVAILABLE'

/** A failed AI call: why, how long to wait and the way to the settings when the way out is there. */
export const AiFailureNotice: FC<AiFailureNoticeProps> = ({ error }) => {
    const t = useTranslations('pages.ai.failureNotice')
    const getErrorMessage = useApiErrorMessage()
    const { retryAfterSeconds, needsSettings } = readAiFailure(error)
    const isModelUnavailable = isApiError(error) && error.code === MODEL_UNAVAILABLE_CODE

    return (
        <ActionAlert
            variant='destructive'
            icon={<TriangleAlert />}
            title={t('title')}
            description={
                <>
                    <span className='block break-keep text-foreground'>{getErrorMessage(error) ?? t('fallback')}</span>
                    {retryAfterSeconds === null ? null : <span className='block break-keep'>{t('retryAfter', { seconds: retryAfterSeconds })}</span>}
                    {isModelUnavailable ? <span className='block break-keep'>{t('reselectModel')}</span> : null}
                </>
            }
            actions={
                needsSettings ? (
                    <Button asChild variant='outline' size='sm'>
                        <Link href={AI_SETTINGS_PATH}>{t('openSettings')}</Link>
                    </Button>
                ) : undefined
            }
        />
    )
}
