'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { NO_PLAY_LAMP } from '@entities/iidx-rank/checker/checker.dto'
import { useProfileRecords } from '@entities/iidx-rank/profile/profile.query'
import { ProfileRecordList } from '@features/iidx-rank/profile-record-list/profile-record-list'
import { ProfileRecordsSkeleton } from '@features/iidx-rank/profile-records-skeleton/profile-records-skeleton'
import { LoadError } from '@shared/ui/load-error'

export type UserPageRecordsTabProps = { handle: string }

export const UserPageRecordsTab: FC<UserPageRecordsTabProps> = ({ handle }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const recordsQuery = useProfileRecords(handle)

    const renderContent = () => {
        if (recordsQuery.data) return <ProfileRecordList records={recordsQuery.data.records.filter((record) => record.lamp !== NO_PLAY_LAMP)} />
        if (!recordsQuery.isError) return <ProfileRecordsSkeleton />

        return (
            <LoadError
                title={t('profile.recordsLoadError')}
                description={t('common.retryLater')}
                retryLabel={t('common.retry')}
                busyLabel={t('ui.loading')}
                isRetrying={recordsQuery.isFetching}
                nextFocusRef={contentRef}
                onRetry={recordsQuery.refetch}
            />
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-1 flex-col outline-none'>
            {renderContent()}
        </div>
    )
}
