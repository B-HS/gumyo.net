import type { FC } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import type { PostListItem } from '@entities/post/post.schema'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { HOME_SECTION_CLASS } from '@widgets/blog/home/home-layout.constant'

const TITLE_ID = 'home-notice-title'
const NOTICE_LIST_HREF = buildArticleListHref({ tagIds: [], isNoticeOnly: true, page: 1 })

type HomeNoticeSectionProps = {
    posts: readonly PostListItem[]
    total: number
}

export const HomeNoticeSection: FC<HomeNoticeSectionProps> = ({ posts, total }) => (
    <section data-slot='home-notice' aria-labelledby={TITLE_ID} className={HOME_SECTION_CLASS}>
        <SectionBar
            eyebrow='NOTICE'
            title='공지'
            titleId={TITLE_ID}
            count={total}
            end={<SectionMoreLink variant='cell' href={NOTICE_LIST_HREF} label='전체' ariaLabel='공지 전체' />}
        />
        <RowList labelledBy={TITLE_ID} hasClosingLine={false}>
            {posts.map((post) => (
                <ListRow
                    key={post.postId}
                    href={createArticlePath(post.postId)}
                    prefetch={false}
                    leading={<Marker tone='signal' label='NOTICE' />}
                    title={post.title}
                    trailing={<Timestamp value={post.publishedAt ?? post.updatedAt} format='date' />}
                />
            ))}
        </RowList>
    </section>
)
