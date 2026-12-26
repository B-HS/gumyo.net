import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { getBoardByKey, readPostPage } from '@entities/trip/community/community.server'
import { postSearchSchema } from '@entities/trip/community/community.validate'
import { getBoardLabel } from '@features/trip/community/get-board-label'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { BoardList } from '@widgets/trip/community/board-list'

type BoardPageProps = PageProps<'/sites/trip/[locale]/boards/[key]'>

export const generateMetadata = async ({ params }: Pick<BoardPageProps, 'params'>) => {
    const [{ key }, locale, t, tBoards] = await Promise.all([params, getLocale(), getTranslations('metadata'), getTranslations('community.boards')])
    const board = await getBoardByKey(key)
    const page = { locale, path: `${BOARDS_PATH}/${encodeURIComponent(key)}` }
    const fallbackDescription = t('boards.description')
    if (board === null) {
        return createPageMetadata('trip', { ...page, title: t('boardNotFound.title'), description: fallbackDescription, robots: NO_INDEX_ROBOTS })
    }

    const { name, description } = getBoardLabel(tBoards, board)
    return createPageMetadata('trip', { ...page, title: name, description: description ?? fallbackDescription })
}

const BoardPage: FC<BoardPageProps> = async ({ params, searchParams }) => {
    const [{ key }, search] = await Promise.all([params, searchParams])
    const board = await getBoardByKey(key)
    if (board === null) notFound()

    const { page, q } = postSearchSchema.parse(search)
    const [session, posts] = await Promise.all([getServerSession(), readPostPage({ boardKey: board.key, page, q })])

    return <BoardList board={board} posts={posts} query={q} isSignedIn={session !== null} />
}

export default BoardPage
