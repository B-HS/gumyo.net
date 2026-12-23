import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import type { FC } from 'react'
import type { Board, PostPage } from '@/entities/community/community.type'

import { PaginationCells } from '@/features/community/pagination-cells'
import { PostList } from '@/features/community/post-list'
import { SearchForm } from '@/features/community/search-form'
import { PAGE_PARAM, SEARCH_QUERY_PARAM } from '@/shared/constant/community'
import { LOGIN_PATH } from '@/shared/constant/route'
import { CellButton } from '@/shared/ui/cell-button'
import { PageBar } from '@/shared/ui/page-bar'

export type BoardListProps = {
    board: Board
    posts: PostPage
    query: string
    isSignedIn: boolean
}

export const BoardList: FC<BoardListProps> = ({ board, posts, query, isSignedIn }) => {
    const t = useTranslations('community.board')
    const tEmpty = useTranslations('community.empty')

    return (
        <div className='flex flex-1 flex-col gap-px bg-seam'>
            <PageBar title={board.name} description={board.description ?? undefined}>
                <p className='hidden items-center bg-background px-3 font-mono text-2xs text-muted-foreground tabular-nums sm:flex'>
                    {t('total', { count: posts.total })}
                </p>

                {isSignedIn ? (
                    <CellButton tone='primary' asChild>
                        <Link href={`/boards/${board.key}/new`}>{t('write')}</Link>
                    </CellButton>
                ) : (
                    <CellButton asChild>
                        <Link href={`${LOGIN_PATH}?next=/boards/${board.key}/new`}>{t('writeSignedOut')}</Link>
                    </CellButton>
                )}
            </PageBar>
            <SearchForm action={`/boards/${board.key}`} defaultQuery={query} />
            <PostList posts={posts.items} emptyLabel={query.length > 0 ? tEmpty('search') : tEmpty('post')} />
            <PaginationCells
                page={posts.page}
                pageCount={posts.pageCount}
                buildHref={(nextPage) =>
                    query.length > 0 ? `?${SEARCH_QUERY_PARAM}=${encodeURIComponent(query)}&${PAGE_PARAM}=${nextPage}` : `?${PAGE_PARAM}=${nextPage}`
                }
            />
            <div aria-hidden className='min-h-0 flex-1 bg-background' />
        </div>
    )
}
