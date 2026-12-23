import dayjs from 'dayjs'
import { getTranslations } from 'next-intl/server'
import { findLatestPosts } from '@/entities/community/community.repository'
import { findPublicTripsForHome } from '@/entities/trip/trip.repository.explore'
import { BoardCells } from '@/features/community/board-cells'
import { PostLines } from '@/features/community/post-lines'
import { PublicTripLines } from '@/features/community/public-trip-lines'
import { SectionHeading } from '@/features/community/section-heading'
import { HOME_POST_LIMIT, HOME_REVIEW_LIMIT, SORT_PARAM, type BoardKind } from '@/shared/constant/community'
import { BOARDS_PATH, EXPLORE_PATH } from '@/shared/constant/route'
import { PageBar } from '@/shared/ui/page-bar'
import { SubBar } from '@/shared/ui/sub-bar'

const TODAY_FORMAT = 'YYYY-MM-DD'
const REVIEW_BOARD_KIND: BoardKind = 'review'
const REVIEW_BOARD_PATH = '/boards/review'

export type CommunityHomeProps = {
    viewerId?: string | null
}

export const CommunityHome = async ({ viewerId = null }: CommunityHomeProps) => {
    const t = await getTranslations('community.home')
    const tEmpty = await getTranslations('community.empty')
    const today = dayjs().format(TODAY_FORMAT)
    const [trips, posts, reviews] = await Promise.all([
        findPublicTripsForHome(today),
        findLatestPosts(HOME_POST_LIMIT, undefined, viewerId),
        findLatestPosts(HOME_REVIEW_LIMIT, REVIEW_BOARD_KIND, viewerId),
    ])

    return (
        <div className='flex flex-1 flex-col gap-px bg-seam'>
            <PageBar title={t('title')} description={t('description')} />
            <SubBar>
                <BoardCells />
            </SubBar>
            <div className='grid gap-px bg-seam lg:grid-cols-2'>
                <section className='flex flex-col gap-px bg-seam'>
                    <SectionHeading title={t('weekTitle')} description={t('weekDesc')} />
                    <PublicTripLines trips={trips.thisWeek} emptyLabel={tEmpty('trip')} />
                    <div aria-hidden className='-mt-px min-h-0 flex-1 bg-card' />
                </section>
                <section className='flex flex-col gap-px bg-seam'>
                    <SectionHeading title={t('monthTitle')} description={t('monthDesc')} />
                    <PublicTripLines trips={trips.thisMonth} emptyLabel={tEmpty('trip')} />
                    <div aria-hidden className='-mt-px min-h-0 flex-1 bg-card' />
                </section>
                <section className='flex flex-col gap-px bg-seam'>
                    <SectionHeading title={t('latestTitle')} description={t('latestDesc')} moreHref={BOARDS_PATH} />
                    <PostLines posts={posts} showBoard emptyLabel={tEmpty('post')} />
                    <div aria-hidden className='-mt-px min-h-0 flex-1 bg-card' />
                </section>
                <section className='flex flex-col gap-px bg-seam'>
                    <SectionHeading title={t('reviewTitle')} description={t('reviewDesc')} moreHref={REVIEW_BOARD_PATH} />
                    <PostLines posts={reviews} emptyLabel={tEmpty('post')} />
                    <div aria-hidden className='-mt-px min-h-0 flex-1 bg-card' />
                </section>
                <section className='flex flex-col gap-px bg-seam'>
                    <SectionHeading title={t('recentTitle')} description={t('recentDesc')} moreHref={EXPLORE_PATH} />
                    <PublicTripLines trips={trips.recent} emptyLabel={tEmpty('trip')} />
                    <div aria-hidden className='-mt-px min-h-0 flex-1 bg-card' />
                </section>
                <section className='flex flex-col gap-px bg-seam'>
                    <SectionHeading title={t('popularTitle')} description={t('popularDesc')} moreHref={`${EXPLORE_PATH}?${SORT_PARAM}=popular`} />
                    <PublicTripLines trips={trips.popular} emptyLabel={tEmpty('trip')} />
                    <div aria-hidden className='-mt-px min-h-0 flex-1 bg-card' />
                </section>
            </div>
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
        </div>
    )
}
