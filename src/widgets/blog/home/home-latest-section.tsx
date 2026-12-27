import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { PostListItem } from '@entities/post/post.schema'
import { PostCard } from '@features/blog/post/post-card'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { LineGrid } from '@shared/ui/line-grid'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { getHomeLatestRevealClass } from '@widgets/blog/home/get-home-latest-reveal-class'
import { HomeLatestEmpty } from '@widgets/blog/home/home-latest-empty.client'
import { HOME_CARD_ROWS_CLASS, HOME_LATEST_COLUMNS_CLASS, HOME_SHARED_ROWS_CLASS } from '@widgets/blog/home/home-layout.constant'

const TITLE_ID = 'home-latest-title'

type HomeLatestSectionProps = {
    posts: readonly PostListItem[]
    total: number
    isStackEnd: boolean
}

export const HomeLatestSection: FC<HomeLatestSectionProps> = ({ posts, total, isStackEnd }) => (
    <section data-slot='home-latest' aria-labelledby={TITLE_ID} className={cn('flex flex-1 flex-col xl:row-span-full', HOME_SHARED_ROWS_CLASS)}>
        <SectionBar
            eyebrow='LATEST'
            title='최근 글'
            titleId={TITLE_ID}
            count={total}
            countUnit='편'
            end={total > 0 ? <SectionMoreLink variant='cell' href={ARTICLE_LIST_PATH} label='전체' ariaLabel='글 전체' /> : undefined}
        />
        {posts.length > 0 ? (
            <LineGrid
                aria-label='최근 글'
                className={cn(HOME_LATEST_COLUMNS_CLASS, 'xl:row-span-full xl:grid-rows-subgrid')}
                frameClassName={cn(
                    HOME_CARD_ROWS_CLASS,
                    HOME_SHARED_ROWS_CLASS,
                    isStackEnd ? 'border-b border-border' : 'xl:border-b xl:border-border',
                )}>
                {posts.map((post, index) => (
                    <PostCard key={post.postId} post={post} className={getHomeLatestRevealClass(index)} />
                ))}
            </LineGrid>
        ) : (
            <div className={cn('flex flex-1 flex-col', HOME_CARD_ROWS_CLASS)}>
                <HomeLatestEmpty />
            </div>
        )}
    </section>
)
