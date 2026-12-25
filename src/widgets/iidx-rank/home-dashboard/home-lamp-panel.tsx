'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { getLampSummary, getScoreGradeDistribution } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { LampDistribution } from '@features/iidx-rank/dashboard-lamp/lamp-distribution'
import { ScoreGradeChart } from '@features/iidx-rank/dashboard-lamp/score-grade-chart'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_GRADE_CHART_CLASS_NAME } from '@shared/iidx-rank/constants/dashboard'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { HomeRecordsPanel } from '@widgets/iidx-rank/home-dashboard/home-records-panel'

type HomeLampPanelProps = {
    userId: string
}

export const HomeLampPanel: FC<HomeLampPanelProps> = ({ userId }) => {
    const t = useTranslations()

    return (
        <HomeRecordsPanel
            userId={userId}
            title={t('home.lampTitle')}
            contentClassName='gap-2'
            end={<SectionMoreLink variant='cell' linkComponent={Link} href='/table' label={t('navigation.checker')} />}>
            {({ charts, records }) => (
                <>
                    <LampDistribution summary={getLampSummary(charts, records)} />
                    <ScoreGradeChart distribution={getScoreGradeDistribution(charts, records)} className={DASHBOARD_GRADE_CHART_CLASS_NAME} />
                </>
            )}
        </HomeRecordsPanel>
    )
}
