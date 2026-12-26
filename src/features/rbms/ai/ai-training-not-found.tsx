import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { getAiHubPath } from '@shared/rbms/lib/ai-path'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

/** A training chart that was deleted or belongs to someone else. */
export const AiTrainingNotFound: FC = () => {
    const t = useTranslations('pages.ai.training.detail')

    return (
        <NotFoundNotice title={t('notFoundTitle')} description={t('notFoundDescription')}>
            <Button asChild>
                <Link href={getAiHubPath('training')}>{t('backToList')}</Link>
            </Button>
        </NotFoundNotice>
    )
}
