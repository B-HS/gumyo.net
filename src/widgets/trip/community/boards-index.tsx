import { getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { findBoards, findLatestPostsByBoard } from '@entities/trip/community/post.repository'
import { PageFrame } from '@features/app-shell/page-frame'
import { getBoardLabel } from '@features/trip/community/get-board-label'
import { PostList } from '@features/trip/community/post-list'
import { Link } from '@shared/i18n/navigation'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { SectionBar } from '@shared/ui/section-bar'
import { SectionMoreLink } from '@shared/ui/section-more-link'

const BOARD_PREVIEW_LIMIT = 5

export type BoardsIndexProps = { viewerId: string | null }

export const BoardsIndex: FC<BoardsIndexProps> = async ({ viewerId }) => {
    const [t, tEmpty, boards] = await Promise.all([getTranslations('community.boards'), getTranslations('community.empty'), findBoards()])
    const previews = await Promise.all(
        boards.map(async (board) => ({
            key: board.key,
            titleId: `board-${board.key}-title`,
            label: getBoardLabel(t, board),
            posts: await findLatestPostsByBoard(board.key, BOARD_PREVIEW_LIMIT, viewerId),
        })),
    )

    return (
        <PageFrame title={t('title')} description={t('description')}>
            {previews.map(({ key, titleId, label, posts }) => (
                <section key={key} aria-labelledby={titleId} className='border-b border-border'>
                    <SectionBar
                        title={label.name}
                        titleId={titleId}
                        description={label.description}
                        end={
                            <SectionMoreLink
                                href={`${BOARDS_PATH}/${key}`}
                                label={t('more')}
                                ariaLabel={`${label.name}, ${t('more')}`}
                                variant='cell'
                                linkComponent={Link}
                            />
                        }
                    />
                    <PostList posts={posts} headingTag='h3' labelledBy={titleId} hasClosingLine={false} empty={{ title: tEmpty('post') }} />
                </section>
            ))}
        </PageFrame>
    )
}
