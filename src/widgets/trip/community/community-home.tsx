import { getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { findLatestPosts } from '@entities/trip/community/post.repository'
import { findPublicTripsForHome } from '@entities/trip/trip/trip-explore.repository'
import { PageFrame } from '@features/app-shell/page-frame'
import { BoardLinks } from '@features/trip/community/board-links'
import { PostList } from '@features/trip/community/post-list'
import { PublicTripLines } from '@features/trip/community/public-trip-lines'
import { Link } from '@shared/i18n/navigation'
import { KST_TIME_ZONE } from '@shared/lib/date'
import { getTodayDateOnly } from '@shared/lib/date-only'
import { HOME_POST_LIMIT, HOME_REVIEW_LIMIT, SORT_PARAM, type BoardKind, type ExploreSort } from '@shared/trip/constants/community'
import { BOARDS_PATH, EXPLORE_PATH } from '@shared/trip/constants/route'
import { Section } from '@shared/ui/section'
import { SectionMoreLink } from '@shared/ui/section-more-link'

export type CommunityHomeProps = { viewerId: string | null }

const REVIEW_BOARD_KIND: BoardKind = 'review'
const POPULAR_SORT: ExploreSort = 'popular'

export const CommunityHome: FC<CommunityHomeProps> = async ({ viewerId }) => {
    const [t, tEmpty, tPagination, trips, posts, reviews] = await Promise.all([
        getTranslations('community.home'),
        getTranslations('community.empty'),
        getTranslations('community.pagination'),
        findPublicTripsForHome(getTodayDateOnly(KST_TIME_ZONE)),
        findLatestPosts(HOME_POST_LIMIT, undefined, viewerId),
        findLatestPosts(HOME_REVIEW_LIMIT, REVIEW_BOARD_KIND, viewerId),
    ])
    const sections = [
        { key: 'week', trips: trips.thisWeek },
        { key: 'month', trips: trips.thisMonth },
        { key: 'latest', posts, isBoardShown: true, moreHref: BOARDS_PATH },
        { key: 'review', posts: reviews, isBoardShown: false, moreHref: `${BOARDS_PATH}/${REVIEW_BOARD_KIND}` },
        { key: 'recent', trips: trips.recent, moreHref: EXPLORE_PATH },
        { key: 'popular', trips: trips.popular, moreHref: `${EXPLORE_PATH}?${SORT_PARAM}=${POPULAR_SORT}` },
    ] as const

    return (
        <PageFrame title={t('title')} description={t('description')} toolbar={<BoardLinks />}>
            <div className='grid grid-cols-1 lg:grid-cols-2'>
                {sections.map((section) => {
                    const title = t(`${section.key}Title`)

                    return (
                        <Section
                            key={section.key}
                            title={title}
                            description={t(`${section.key}Desc`)}
                            className='last:border-b lg:odd:border-e'
                            foot={
                                'moreHref' in section ? (
                                    <SectionMoreLink
                                        href={section.moreHref}
                                        label={tPagination('more')}
                                        ariaLabel={`${title}, ${tPagination('more')}`}
                                        variant='foot'
                                        linkComponent={Link}
                                    />
                                ) : null
                            }>
                            {'trips' in section ? (
                                <PublicTripLines trips={section.trips} label={title} hasClosingLine={false} empty={{ title: tEmpty('trip') }} />
                            ) : (
                                <PostList
                                    posts={section.posts}
                                    density='line'
                                    isBoardShown={section.isBoardShown}
                                    label={title}
                                    hasClosingLine={false}
                                    empty={{ title: tEmpty('post') }}
                                />
                            )}
                        </Section>
                    )
                })}
            </div>
        </PageFrame>
    )
}
