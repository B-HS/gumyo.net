import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import type { AiProfileSampleLevel } from '@entities/rbms/ai-profile/ai-profile.schema'
import type { AiEvidenceGrade } from '@entities/rbms/ai/ai.schema'

export type AiSampleBadgeProps = { evidence: AiEvidenceGrade; sampleLevel: AiProfileSampleLevel }

/** Whether a value of the profile passed its test, and how much data stands behind it. */
export const AiSampleBadge: FC<AiSampleBadgeProps> = ({ evidence, sampleLevel }) => {
    const t = useTranslations('pages.ai')

    return (
        <Badge variant='outline'>
            {t(`evidence.${evidence}`)} · {t(`profile.sampleLevel.${sampleLevel}`)}
        </Badge>
    )
}
