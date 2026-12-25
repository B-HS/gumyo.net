'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { LAMPS, NO_PLAY_LAMP } from '@entities/iidx-rank/checker/checker.dto'
import { useProfile, useProfileRecords } from '@entities/iidx-rank/profile/profile.query'
import { ProfileEamusementSummary } from '@features/iidx-rank/profile-eamusement-summary/profile-eamusement-summary'
import { ProfileLampSummary } from '@features/iidx-rank/profile-lamp-summary/profile-lamp-summary'
import { ProfileRecordsSkeleton } from '@features/iidx-rank/profile-records-skeleton/profile-records-skeleton'
import { LoadError } from '@shared/ui/load-error'

export type UserPageOverviewTabProps = { handle: string }

const PLAYED_LAMPS = LAMPS.filter((lamp) => lamp !== NO_PLAY_LAMP).toReversed()

export const UserPageOverviewTab: FC<UserPageOverviewTabProps> = ({ handle }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const t = useTranslations()
    const profileQuery = useProfile(handle, true)
    const recordsQuery = useProfileRecords(handle)

    const renderLampSummary = () => {
        if (!recordsQuery.data)
            return recordsQuery.isError ? (
                <LoadError
                    title={t('profile.recordsLoadError')}
                    description={t('common.retryLater')}
                    retryLabel={t('common.retry')}
                    busyLabel={t('ui.loading')}
                    isRetrying={recordsQuery.isFetching}
                    nextFocusRef={contentRef}
                    onRetry={recordsQuery.refetch}
                />
            ) : (
                <ProfileRecordsSkeleton />
            )

        const playedRecords = recordsQuery.data.records.filter((record) => record.lamp !== NO_PLAY_LAMP)
        const items = PLAYED_LAMPS.map((lamp) => ({ lamp, count: playedRecords.filter((record) => record.lamp === lamp).length }))

        return <ProfileLampSummary items={items} total={playedRecords.length} />
    }

    return (
        <>
            {profileQuery.data?.eamusement ? <ProfileEamusementSummary eamusement={profileQuery.data.eamusement} /> : null}
            <div ref={contentRef} tabIndex={-1} className='min-w-0 outline-none'>
                {renderLampSummary()}
            </div>
        </>
    )
}
