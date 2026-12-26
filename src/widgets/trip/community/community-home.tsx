import { getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { readCommunityHome } from '@entities/trip/home/home.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { BoardLinks } from '@features/trip/community/board-links'
import { PostList } from '@features/trip/community/post-list'
import { PublicTripLines } from '@features/trip/community/public-trip-lines'
import { Link } from '@shared/i18n/navigation'
import { SORT_PARAM, type BoardKind, type ExploreSort } from '@shared/trip/constants/community'
import { BOARDS_PATH, EXPLORE_PATH } from '@shared/trip/constants/route'
import { Section } from '@shared/ui/section'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const REVIEW_BOARD_KIND: BoardKind = 'review'
const POPULAR_SORT: ExploreSort = 'popular'

export const CommunityHome: FC = async () => {
    const [t, tEmpty, tPagination, home] = await Promise.all([
        getTranslations('community.home'),
        getTranslations('community.empty'),
        getTranslations('community.pagination'),
        readCommunityHome(),
    ])
    const sections = [
        { key: 'week', trips: home.thisWeek },
        { key: 'month', trips: home.thisMonth },
        { key: 'latest', posts: home.posts, isBoardShown: true, moreHref: BOARDS_PATH },
        { key: 'review', posts: home.reviews, isBoardShown: false, moreHref: `${BOARDS_PATH}/${REVIEW_BOARD_KIND}` },
        { key: 'recent', trips: home.recent, moreHref: EXPLORE_PATH },
        { key: 'popular', trips: home.popular, moreHref: `${EXPLORE_PATH}?${SORT_PARAM}=${POPULAR_SORT}` },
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
