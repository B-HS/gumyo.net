'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DIFFICULTIES } from '@entities/iidx-rank/catalog/catalog.dto'
import { BarCountList } from '@features/iidx-rank/bar-count-list/bar-count-list'
import { formatCount } from '@shared/ui/format-count'
import { HomeCatalogPanel } from '@widgets/iidx-rank/home-dashboard/home-catalog-panel'

const LABEL_CLASS_NAME = 'w-24'

export const HomeGuestCompositionPanel: FC = () => {
    const t = useTranslations()
    const toItem = (id: string, label: string, count: number, total: number) => ({
        id,
        label,
        ratio: count / total,
        value: formatCount(count),
        isMuted: count === 0,
    })

    return (
        <HomeCatalogPanel title={t('home.compositionTitle')} contentClassName='gap-3'>
            {({ charts }) => (
                <>
                    <BarCountList
                        title={t('checker.difficultyLabel')}
                        labelClassName={LABEL_CLASS_NAME}
                        className='min-h-fit flex-[3]'
                        items={DIFFICULTIES.map((difficulty) =>
                            toItem(
                                difficulty,
                                t(`difficulty.${difficulty}`),
                                charts.filter((chart) => chart.difficulty === difficulty).length,
                                charts.length,
                            ),
                        )}
                    />
                    <BarCountList
                        title={t('checker.personalCharts')}
                        labelClassName={LABEL_CLASS_NAME}
                        className='min-h-fit flex-[2]'
                        items={[
                            toItem('normal', t('checker.normalModeShort'), charts.filter((chart) => chart.normalPersonal).length, charts.length),
                            toItem('hard', t('checker.hardModeShort'), charts.filter((chart) => chart.hardPersonal).length, charts.length),
                        ]}
                    />
                </>
            )}
        </HomeCatalogPanel>
    )
}
