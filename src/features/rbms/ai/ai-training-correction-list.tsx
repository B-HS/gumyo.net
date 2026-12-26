import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { type AiTrainingChartDetail, isAiTrainingCorrectionField, isAiTrainingPatternKind } from '@entities/rbms/ai-training/ai-training.schema'
import { useAiTrainingFocusLabel } from '@shared/rbms/hooks/use-ai-weakness-label'

export type AiTrainingCorrectionListProps = { corrections: AiTrainingChartDetail['corrections'] }

/** What the server changed in the plan of the AI before it laid the chart out. */
export const AiTrainingCorrectionList: FC<AiTrainingCorrectionListProps> = ({ corrections }) => {
    const t = useTranslations('pages.ai.training')
    const getFocusLabel = useAiTrainingFocusLabel()

    const formatValue = (field: string, value: string | number | null) => {
        if (value === null) return t('corrections.dropped')
        if (field === 'focus_key') return getFocusLabel(String(value))
        if (field === 'kind' && typeof value === 'string' && isAiTrainingPatternKind(value)) return t(`kind.${value}`)
        return String(value)
    }

    return (
        <ul aria-label={t('corrections.label')} className='flex flex-col divide-y divide-border border border-border'>
            {corrections.map(({ section, field, from, to }) => (
                <li key={`${section ?? 'chart'}:${field}`} className='px-3 py-1.5 text-xs leading-5 break-keep tabular-nums'>
                    {section === null ? t('corrections.chart') : t('corrections.section', { index: section + 1 })}{' '}
                    {isAiTrainingCorrectionField(field) ? t(`corrections.field.${field}`) : field}: {formatValue(field, from)} →{' '}
                    {formatValue(field, to)}
                </li>
            ))}
        </ul>
    )
}
