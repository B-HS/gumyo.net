import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { PageFrame } from '@features/app-shell/page-frame'
import { AiTrainingNotFound } from '@features/rbms/ai/ai-training-not-found'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

export const generateMetadata = async () => {
    const t = await getTranslations('pages.ai.training.detail')
    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

const AiTrainingNotFoundPage = () => {
    const t = useTranslations('ai.trainingDetail')

    return (
        <PageFrame title={t('title')} titleTag='p'>
            <AiTrainingNotFound />
        </PageFrame>
    )
}

export default AiTrainingNotFoundPage
