import { useTranslations } from 'next-intl'
import { PageFrame } from '@features/app-shell/page-frame'
import { AiTrainingNotFound } from '@features/rbms/ai/ai-training-not-found'

const AiTrainingNotFoundPage = () => {
    const t = useTranslations('ai.trainingDetail')

    return (
        <PageFrame title={t('title')} titleTag='p'>
            <AiTrainingNotFound />
        </PageFrame>
    )
}

export default AiTrainingNotFoundPage
