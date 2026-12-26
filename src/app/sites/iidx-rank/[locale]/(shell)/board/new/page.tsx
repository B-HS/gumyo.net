import { getTranslations } from 'next-intl/server'
import { readSession } from '@entities/iidx-rank/auth/session.server'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { BoardEditorFrame } from '@widgets/iidx-rank/board-editor/board-editor-frame'
import { BoardPostCreate } from '@widgets/iidx-rank/board-editor/board-post-create'

const BoardPostCreatePage = async () => {
    const [t, session] = await Promise.all([getTranslations('board'), readSession()])

    return (
        <BoardEditorFrame title={t('createTitle')}>
            <BoardPostCreate initialUserId={session?.user.id ?? null} initialIsAdmin={isAdminRole(session?.user.role)} />
        </BoardEditorFrame>
    )
}

export const generateMetadata = async () => {
    const t = await getTranslations('board')
    return { title: t('createTitle'), robots: NO_INDEX_FOLLOW_ROBOTS }
}

export default BoardPostCreatePage
