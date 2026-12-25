import { FileText, Heart, Map, UserX } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { getBlockedIds } from '@entities/trip/community/community.cache'
import { findPostsByAuthor } from '@entities/trip/community/post.repository'
import { findIsUserBanned, findLikedTrips, findPublicTripsByOwner } from '@entities/trip/profile/profile.repository'
import type { PublicProfile } from '@entities/trip/profile/profile.type'
import { PROFILE_TABS, type ProfileTab } from '@entities/trip/profile/profile.validate'
import { PageFrame } from '@features/app-shell/page-frame'
import { ProfileHeader } from '@features/profile-header/profile-header'
import { PostList } from '@features/trip/community/post-list'
import { PublicTripGrid } from '@features/trip/community/public-trip-grid'
import { Link } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { PAGE_PARAM, PROFILE_TAB_PARAM } from '@shared/trip/constants/community'
import { PROFILE_SETTINGS_PATH } from '@shared/trip/constants/route'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import { CountText } from '@shared/ui/count-text'
import { PageNav } from '@shared/ui/page-nav'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { ProfileModerationWidget } from '@widgets/trip/profile/profile-moderation-widget'

export type ProfilePageProps = {
    profile: PublicProfile
    username: string
    tab: ProfileTab
    page: number
    viewer: { id: string; isAdmin: boolean } | null
}

const PAGE_LABEL = '{page}'
const BANNER_SIZES = '100vw'

const findTabPage = async (tab: ProfileTab, userId: string, page: number, viewerId: string | null) => {
    if (tab === 'posts') {
        const { data: posts, pagination } = await findPostsByAuthor(userId, page, viewerId)
        return { posts, trips: null, page: pagination.page, total: pagination.total, totalPages: pagination.totalPages }
    }

    const { items: trips, page: tripPage, total, pageCount } = await (tab === 'trips' ? findPublicTripsByOwner : findLikedTrips)(userId, page)
    return { posts: null, trips, page: tripPage, total, totalPages: pageCount }
}

const readIsBlocked = async (viewerId: string | null, userId: string) => viewerId !== null && (await getBlockedIds(viewerId)).includes(userId)

export const ProfilePage: FC<ProfilePageProps> = async ({ profile, username, tab, page, viewer }) => {
    const viewerId = viewer?.id ?? null
    const isOwner = viewerId === profile.id
    const canSuspend = viewer !== null && viewer.isAdmin && !isOwner
    const [t, tCommunity, content, isBlocked, isSuspended] = await Promise.all([
        getTranslations('profile'),
        getTranslations('community'),
        findTabPage(tab, profile.id, page, viewerId),
        readIsBlocked(viewerId, profile.id),
        canSuspend && findIsUserBanned(profile.id),
    ])

    const sectionTitle = t(`sections.${tab}`)
    const getTabHref = (targetTab: ProfileTab) => `${getProfilePathname(username)}?${PROFILE_TAB_PARAM}=${targetTab}`

    const renderAction = () => {
        if (viewer === null) return null
        if (!isOwner)
            return (
                <ProfileModerationWidget
                    userId={profile.id}
                    name={profile.name}
                    isBlocked={isBlocked}
                    canSuspend={canSuspend}
                    isSuspended={isSuspended}
                />
            )

        return (
            <Button asChild variant='outline' size='sm'>
                <Link href={PROFILE_SETTINGS_PATH}>{t('settings.title')}</Link>
            </Button>
        )
    }

    return (
        <PageFrame
            title={profile.name}
            titleTag='p'
            scrollKey={String(content.page)}
            bottom={
                content.total === 0 ? null : (
                    <PageNav
                        page={content.page}
                        totalPages={content.totalPages}
                        getHref={(targetPage) => `${getTabHref(tab)}&${PAGE_PARAM}=${targetPage}`}
                        linkComponent={Link}
                        leading={
                            <p className='min-w-0 truncate text-2xs leading-normal text-muted-foreground'>
                                {tCommunity('board.total', { count: content.total })}
                            </p>
                        }
                        labels={{
                            nav: tCommunity('pagination.aria'),
                            previous: tCommunity('pagination.prev'),
                            previousShort: tCommunity('pagination.prev'),
                            next: tCommunity('pagination.next'),
                            nextShort: tCommunity('pagination.next'),
                            page: PAGE_LABEL,
                        }}
                    />
                )
            }>
            <ProfileHeader
                name={profile.name}
                handle={username}
                avatarUrl={profile.image}
                headingTag='h1'
                bio={profile.bio}
                banner={profile.bannerUrl ? <Image src={profile.bannerUrl} alt='' sizes={BANNER_SIZES} fill /> : null}
                facts={[
                    { id: 'points', label: t('header.points'), value: <CountText value={profile.points} />, isMuted: profile.points === 0 },
                    { id: 'joined', label: t('header.joined'), value: <Timestamp value={profile.createdAt} format='date' />, isMono: true },
                ]}
                action={renderAction()}
            />
            <BarLinkGroup
                variant='tab'
                label={t('tabs.aria')}
                value={tab}
                items={PROFILE_TABS.map((value) => ({ value, label: t(`tabs.${value}`), href: getTabHref(value) }))}
                linkComponent={Link}
                className='print:hidden'
            />
            <Section title={sectionTitle} className='grow'>
                {content.posts ? (
                    <PostList
                        posts={content.posts}
                        isBoardShown
                        label={sectionTitle}
                        headingTag='h3'
                        empty={
                            isBlocked
                                ? { size: 'page', icon: <UserX />, title: t('blocked.title'), description: t('blocked.description') }
                                : { size: 'page', icon: <FileText />, title: tCommunity('empty.post') }
                        }
                    />
                ) : (
                    <PublicTripGrid
                        trips={content.trips}
                        label={sectionTitle}
                        headingTag='h3'
                        empty={
                            tab === 'likes'
                                ? { size: 'page', icon: <Heart />, title: tCommunity('empty.likedTrip') }
                                : { size: 'page', icon: <Map />, title: tCommunity('empty.trip') }
                        }
                    />
                )}
            </Section>
        </PageFrame>
    )
}
