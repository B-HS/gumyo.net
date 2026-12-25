import { ListMusic } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { ProfileRecord } from '@entities/iidx-rank/profile/profile.dto'
import { formatChartTitle } from '@shared/iidx-rank/lib/chart-title'
import { EmptyState } from '@shared/ui/empty-state'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { Timestamp } from '@shared/ui/timestamp'

export type ProfileRecordListProps = { records: readonly ProfileRecord[] }

export const ProfileRecordList: FC<ProfileRecordListProps> = ({ records }) => {
    const t = useTranslations()

    if (records.length === 0)
        return <EmptyState icon={<ListMusic />} title={t('profile.recordsEmptyTitle')} description={t('profile.recordsEmptyDescription')} />

    return (
        <RowList label={t('profile.tabRecords')}>
            {records.map((record) => (
                <ListRow
                    key={record.chartId}
                    title={formatChartTitle(record.title, record.difficulty)}
                    description={`${t(`difficulty.${record.difficulty}`)} · ${record.version}`}
                    trailing={
                        <div className='grid justify-items-end gap-0.5'>
                            <span className='text-xs leading-normal font-medium text-foreground'>
                                {t(`lamp.${record.lamp}`)}
                                {record.scoreGrade ? ` · ${record.scoreGrade}` : null}
                            </span>
                            <Timestamp value={record.updatedAt} format='date' titlePrefix={t('profile.recordUpdatedAt')} />
                        </div>
                    }
                />
            ))}
        </RowList>
    )
}
