import { getLocale, getTranslations } from 'next-intl/server'
import { getServerSession } from '@entities/trip/auth/session.server'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { BOARDS_PATH } from '@shared/trip/constants/route'
import { BoardsIndex } from '@widgets/trip/community/boards-index'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.boards')
    return createPageMetadata('trip', { locale: await getLocale(), path: BOARDS_PATH, title: t('title'), description: t('description') })
}

const BoardsPage = async () => {
    const session = await getServerSession()

    return <BoardsIndex viewerId={session?.user.id ?? null} />
}

export default BoardsPage
