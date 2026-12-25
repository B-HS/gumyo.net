import { getTranslations } from 'next-intl/server'
import { getBoardViewer } from '@entities/iidx-rank/board/board.server'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { BoardEditorFrame } from '@widgets/iidx-rank/board-editor/board-editor-frame'
import { BoardPostCreate } from '@widgets/iidx-rank/board-editor/board-post-create'

const BoardPostCreatePage = async () => {
    const [t, viewer] = await Promise.all([getTranslations('board'), getBoardViewer()])

    return (
        <BoardEditorFrame title={t('createTitle')}>
            <BoardPostCreate initialUserId={viewer?.id ?? null} initialIsAdmin={isAdminRole(viewer?.role)} />
        </BoardEditorFrame>
    )
}

export const generateMetadata = async () => {
    const t = await getTranslations('board')
    return { title: t('createTitle'), robots: NO_INDEX_FOLLOW_ROBOTS }
}

export default BoardPostCreatePage
