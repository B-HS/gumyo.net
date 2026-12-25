'use client'

import { CircleUserRound, UserRoundPen } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MyProfile } from '@entities/iidx-rank/profile/profile.dto'
import { useMyProfile, useProfile } from '@entities/iidx-rank/profile/profile.query'
import { DashboardQueryPanel } from '@features/iidx-rank/dashboard-panel/dashboard-query-panel'
import { DashboardIdentity } from '@features/iidx-rank/dashboard-profile/dashboard-identity'
import { Link } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { BarButton } from '@shared/ui/bar-button'
import { HomeImportStatus } from '@widgets/iidx-rank/home-dashboard/home-import-status'

type HomeProfilePanelProps = {
    userId: string
    initialProfile: MyProfile | null
}

const SETTINGS_PATHNAME = '/settings'
const BAR_ICON_CLASS_NAME = 'size-3'

export const HomeProfilePanel: FC<HomeProfilePanelProps> = ({ userId, initialProfile }) => {
    const t = useTranslations()
    const { data, isError, isFetching, refetch } = useMyProfile(true)
    const myProfile = [data, initialProfile].find((candidate) => candidate?.userId === userId) ?? undefined
    const { data: profile } = useProfile(myProfile?.handle ?? '', myProfile !== undefined)

    return (
        <DashboardQueryPanel
            title={t('home.profileTitle')}
            contentClassName='p-0'
            end={
                <>
                    {myProfile ? (
                        <BarButton
                            label={t('navigation.myPage')}
                            icon={<CircleUserRound className={BAR_ICON_CLASS_NAME} />}
                            href={getProfilePathname(myProfile.handle)}
                            linkComponent={Link}
                        />
                    ) : null}
                    <BarButton
                        label={t('navigation.profileSettings')}
                        icon={<UserRoundPen className={BAR_ICON_CLASS_NAME} />}
                        href={SETTINGS_PATHNAME}
                        linkComponent={Link}
                    />
                </>
            }
            data={myProfile}
            isError={isError}
            isRetrying={isFetching}
            onRetry={() => refetch()}
            errorMessage={t('home.profileLoadError')}
            loadingLabel={t('profile.loading')}>
            {({ name, handle, avatarUrl, isPublic }) => (
                <>
                    <DashboardIdentity name={name} handle={handle} avatarUrl={avatarUrl} isPublic={isPublic} counts={profile ?? null} />
                    <HomeImportStatus />
                </>
            )}
        </DashboardQueryPanel>
    )
}
