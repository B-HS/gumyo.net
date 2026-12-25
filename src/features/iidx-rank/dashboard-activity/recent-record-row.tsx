import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { RecentRecord } from '@entities/iidx-rank/dashboard/dashboard-summary'
import { LampSwatch } from '@features/iidx-rank/lamp-swatch/lamp-swatch'
import { formatChartTitle } from '@shared/iidx-rank/lib/chart-title'
import { CountText } from '@shared/ui/count-text'
import { ListRow, type ListRowProps } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

export type RecentRecordRowProps = Pick<ListRowProps, 'isInert'> & {
    record: Pick<RecentRecord, 'title' | 'difficulty' | 'version' | 'lamp' | 'scoreGrade' | 'exScore' | 'updatedAt'>
}

export const RecentRecordRow: FC<RecentRecordRowProps> = ({ record, isInert }) => {
    const t = useTranslations()

    return (
        <ListRow
            isInert={isInert}
            title={formatChartTitle(record.title, record.difficulty)}
            leading={<LampSwatch lamp={record.lamp} />}
            description={`${t(`difficulty.${record.difficulty}`)} · ${record.version}`}
            trailing={
                <div className='grid justify-items-end gap-0.5'>
                    <p className='flex items-baseline gap-1.5 text-xs leading-normal font-medium text-foreground'>
                        <span>{t(`lamp.${record.lamp}`)}</span>
                        {record.scoreGrade ? <span title={t('checker.detailScoreGrade')}>{record.scoreGrade}</span> : null}
                    </p>
                    <p className='flex items-baseline gap-1.5 leading-normal'>
                        {record.exScore === null ? null : (
                            <span title={t('checker.detailExScore')}>
                                <CountText label={t('home.exScoreShort')} value={record.exScore} />
                            </span>
                        )}
                        <Timestamp value={record.updatedAt} />
                    </p>
                </div>
            }
        />
    )
}
