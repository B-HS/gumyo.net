import { useId, type FC } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import { cn } from '@sharpening/core/lib/cn'
import type { PostListItem } from '@entities/post/post.schema'
import { buildArticleListHref } from '@features/blog/article-list/build-article-list-href'
import { createArticlePath } from '@shared/blog/constants/article-path'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { HOME_SECTION_CLASS } from '@widgets/blog/home/home-layout.constant'

const NOTICE_LIST_HREF = buildArticleListHref({ tagIds: [], isNoticeOnly: true, page: 1 })

type HomeNoticeSectionProps = {
    posts: readonly PostListItem[]
    total: number
    className?: string
}

export const HomeNoticeSection: FC<HomeNoticeSectionProps> = ({ posts, total, className }) => {
    const titleId = useId()

    return (
        <section data-slot='home-notice' aria-labelledby={titleId} className={cn(HOME_SECTION_CLASS, className)}>
            <SectionBar
                eyebrow='NOTICE'
                title='공지'
                titleId={titleId}
                count={total}
                end={<SectionMoreLink variant='cell' href={NOTICE_LIST_HREF} label='전체' ariaLabel='공지 전체' />}
            />
            <RowList labelledBy={titleId} hasClosingLine={false}>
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
}
