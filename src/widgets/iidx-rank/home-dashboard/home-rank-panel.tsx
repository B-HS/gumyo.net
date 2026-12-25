'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { getRankLampDistribution } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { CheckerModeToggle } from '@features/iidx-rank/checker-mode-toggle/checker-mode-toggle'
import { RankLampList } from '@features/iidx-rank/dashboard-lamp/rank-lamp-list'
import type { CheckerMode } from '@shared/iidx-rank/constants/checker'
import { HomeRecordsPanel } from '@widgets/iidx-rank/home-dashboard/home-records-panel'

type HomeRankPanelProps = {
    userId: string
}

const RANK_MODE_TITLE_KEYS = { normal: 'rankNormalTitle', hard: 'rankHardTitle' } as const satisfies Record<CheckerMode, string>

export const HomeRankPanel: FC<HomeRankPanelProps> = ({ userId }) => {
    const [mode, setMode] = useState<CheckerMode>('hard')
    const t = useTranslations('home')

    return (
        <HomeRecordsPanel
            userId={userId}
            title={t('rankTitle')}
            contentClassName='py-3'
            end={<CheckerModeToggle value={mode} onValueChange={setMode} />}>
            {({ charts, records }) => (
                <RankLampList title={t(RANK_MODE_TITLE_KEYS[mode])} sections={getRankLampDistribution(charts, records)[mode]} />
            )}
        </HomeRecordsPanel>
    )
}
