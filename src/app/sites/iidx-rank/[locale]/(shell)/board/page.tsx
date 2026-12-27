import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { type FC, Suspense } from 'react'
import { readSession } from '@entities/iidx-rank/auth/session.server'
import { getBoardListPathname, getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { boardPostsQueryOptions } from '@entities/iidx-rank/board/board.query-options'
import { getBoardPostList } from '@entities/iidx-rank/board/board.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { CollectionJsonLd } from '@features/iidx-rank/json-ld/collection-json-ld'
import { IIDX_RANK_OG_IMAGE } from '@shared/iidx-rank/constants/og-image'
import { parsePageParam } from '@shared/lib/pagination'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { BoardList } from '@widgets/iidx-rank/board-list/board-list'
import { BoardListSkeleton } from '@widgets/iidx-rank/board-list/board-list-skeleton'

type BoardListPageProps = Pick<PageProps<'/sites/iidx-rank/[locale]/board'>, 'searchParams'>

const FIRST_PAGE = 1

const readPage = async (searchParams: BoardListPageProps['searchParams']) => parsePageParam((await searchParams).page) ?? FIRST_PAGE

export const generateMetadata = async ({ searchParams }: BoardListPageProps) => {
    const [page, locale, t] = await Promise.all([readPage(searchParams), getLocale(), getTranslations()])

    return createPageMetadata('iidx-rank', {
        locale,
        path: getBoardListPathname(page),
        title: page > FIRST_PAGE ? t('seo.boardPagedTitle', { page }) : t('navigation.board'),
        description: t('seo.boardDescription'),
        image: IIDX_RANK_OG_IMAGE,
    })
}

const BoardListContent = async ({ searchParams }: BoardListPageProps) => {
    const page = await readPage(searchParams)
    const [postList, session, t] = await Promise.all([getBoardPostList(page), readSession(), getTranslations()])
    const queryClient = getQueryClient()

    await queryClient.prefetchQuery(boardPostsQueryOptions(page, async () => postList))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <CollectionJsonLd
                pathname={getBoardListPathname(page)}
                title={t('navigation.board')}
                description={t('seo.boardDescription')}
                items={[...postList.notices, ...postList.posts].map(({ id, title }) => ({ name: title, pathname: getBoardPostPathname(id) }))}
            />
            <BoardList page={page} initialUserId={session?.user.id ?? null} />
        </HydrationBoundary>
    )
}

const BoardListPage: FC<BoardListPageProps> = ({ searchParams }) => {
    const t = useTranslations('navigation')

    return (
        <Suspense
            fallback={
                <PageFrame title={t('board')}>
                    <BoardListSkeleton />
                </PageFrame>
            }>
            <BoardListContent searchParams={searchParams} />
        </Suspense>
    )
}

export default BoardListPage
