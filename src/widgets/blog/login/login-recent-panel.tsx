import type { FC } from 'react'
import type { PostListItem } from '@entities/post/post.schema'
import { ARTICLE_LIST_PATH, createArticlePath } from '@shared/blog/constants/article-path'
import { EmptyState } from '@shared/ui/empty-state'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { LOGIN_RECENT_REVEAL_CLASS_NAMES } from '@widgets/blog/login/login-recent-reveal.constant'

export type LoginRecentPanelProps = { posts: readonly PostListItem[] }

const TITLE_ID = 'login-recent-title'

export const LoginRecentPanel: FC<LoginRecentPanelProps> = ({ posts }) => (
    <section data-slot='login-recent' aria-labelledby={TITLE_ID} className='-mb-px flex min-w-0 flex-1 flex-col bg-card'>
        <SectionBar
            eyebrow='LATEST'
            title='최근 글'
            titleId={TITLE_ID}
            end={<SectionMoreLink variant='cell' href={ARTICLE_LIST_PATH} label='전체' ariaLabel='글 전체' />}
        />
        {posts.length === 0 ? (
            <EmptyState title='아직 공개된 글이 없습니다' />
        ) : (
            <RowList labelledBy={TITLE_ID}>
                {posts.map(({ postId, title, excerpt, publishedAt, updatedAt }, index) => (
                    <ListRow
                        key={postId}
                        href={createArticlePath(postId)}
                        prefetch={false}
                        title={title}
                        description={excerpt}
                        trailing={<Timestamp value={publishedAt ?? updatedAt} format='date' />}
                        className={LOGIN_RECENT_REVEAL_CLASS_NAMES[index]}
                    />
                ))}
            </RowList>
        )}
    </section>
)
