'use client'

import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@sharpening/core/components/tabs'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import { useProfile, useToggleFollow } from '@entities/iidx-rank/profile/profile.query'
import { ProfileHeader } from '@features/profile-header/profile-header'
import { Link } from '@shared/i18n/navigation'
import { updateSearchParams } from '@shared/lib/search-params'
import { BusyButton } from '@shared/ui/busy-button'
import { CountText } from '@shared/ui/count-text'
import { LoadError } from '@shared/ui/load-error'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'
import { UserPageSkeleton } from '@widgets/iidx-rank/user-page/user-page-skeleton'
import { USER_PAGE_TAB_QUERY_PARAM, USER_PAGE_TABS } from '@widgets/iidx-rank/user-page/user-page-tabs'

export type UserPageProps = { handle: string; initialUserId: string | null }

export const UserPage: FC<UserPageProps> = ({ handle, initialUserId }) => {
    const contentRef = useRef<HTMLDivElement>(null)
    const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false)
    const t = useTranslations()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const profileQuery = useProfile(handle, isAligned)
    const toggleFollow = useToggleFollow(handle)
    const searchParams = useSearchParams()
    const activeTab = USER_PAGE_TABS.find(({ id }) => id === searchParams.get(USER_PAGE_TAB_QUERY_PARAM)) ?? USER_PAGE_TABS[0]

    const handleTabChange = (tabId: string) =>
        updateSearchParams({ [USER_PAGE_TAB_QUERY_PARAM]: tabId === USER_PAGE_TABS[0].id ? null : tabId }, 'pushState')

    const renderContent = () => {
        if (!isAligned) return <UserPageSkeleton />

        const profile = profileQuery.data

        if (!profile)
            return profileQuery.isError ? (
                <LoadError
                    variant='page'
                    title={t('profile.loadErrorTitle')}
                    description={t('profile.loadErrorDescription')}
                    retryLabel={t('common.retry')}
                    busyLabel={t('ui.loading')}
                    isRetrying={profileQuery.isFetching}
                    nextFocusRef={contentRef}
                    onRetry={profileQuery.refetch}
                />
            ) : (
                <UserPageSkeleton />
            )

        const handleToggleFollow = () => {
            if (viewerId === null) {
                setIsAuthDialogOpen(true)
                return
            }

            toggleFollow.mutate(!profile.isFollowing)
        }

        return (
            <>
                <ProfileHeader
                    name={profile.name}
                    handle={profile.handle}
                    avatarUrl={profile.avatarUrl}
                    headingTag='h2'
                    bio={profile.bio}
                    badge={
                        profile.isPublic ? null : (
                            <Badge variant='outline'>
                                <Lock aria-hidden='true' />
                                {t('profile.privateBadge')}
                            </Badge>
                        )
                    }
                    facts={[
                        { id: 'followers', label: t('profile.followerLabel'), value: <CountText value={profile.followerCount} /> },
                        { id: 'played', label: t('profile.playedLabel'), value: <CountText value={profile.playedCount} /> },
                    ]}
                    action={
                        profile.isOwner ? (
                            <Button variant='outline' size='sm' asChild>
                                <Link href='/settings'>{t('profile.openSettings')}</Link>
                            </Button>
                        ) : (
                            <BusyButton variant='outline' isBusy={toggleFollow.isPending} busyLabel={t('ui.loading')} onClick={handleToggleFollow}>
                                {profile.isFollowing ? t('social.unfollow') : t('social.follow')}
                            </BusyButton>
                        )
                    }
                />
                <Tabs value={activeTab.id} onValueChange={handleTabChange} className='min-w-0 flex-1'>
                    <TabsList aria-label={t('profile.tabsLabel')}>
                        {USER_PAGE_TABS.map(({ id, labelKey }) => (
                            <TabsTrigger key={id} value={id}>
                                {t(`profile.${labelKey}`)}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                    {USER_PAGE_TABS.map(({ id, component: TabComponent }) => (
                        <TabsContent key={id} value={id} className='min-w-0 flex-col data-[state=active]:flex data-[state=active]:flex-1'>
                            <TabComponent handle={handle} />
                        </TabsContent>
                    ))}
                </Tabs>
                <AuthDialog open={isAuthDialogOpen} onOpenChange={setIsAuthDialogOpen} />
            </>
        )
    }

    return (
        <div ref={contentRef} tabIndex={-1} className='flex min-w-0 flex-1 flex-col outline-none'>
            {renderContent()}
        </div>
    )
}
