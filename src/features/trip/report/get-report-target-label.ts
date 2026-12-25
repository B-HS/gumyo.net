import type { useTranslations } from 'next-intl'
import type { ReportView } from '@entities/trip/community/community.type'

/** Names the target of a report. A target that is gone has no name of its own, so its state is told instead. */
export const getReportTargetLabel = (
    t: ReturnType<typeof useTranslations<never>>,
    { kind, targetState, targetLabel }: Pick<ReportView, 'kind' | 'targetState' | 'targetLabel'>,
) => {
    if (targetState === 'withdrawn') return t('error.withdrawnUser')
    if (targetState === 'deleted') return kind === 'comment' ? t('error.deletedComment') : t('error.deletedPost')
    return targetState === 'missing' || targetLabel === null ? t('error.noTarget') : targetLabel
}
