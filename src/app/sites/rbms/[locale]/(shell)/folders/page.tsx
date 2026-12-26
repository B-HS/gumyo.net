import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { requireGameUser } from '@entities/rbms/auth/game-session.server'
import { foldersQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { ViewerGate } from '@features/rbms/viewer-gate/viewer-gate'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'
import { FOLDERS_PATH } from '@shared/rbms/constants/route'
import { FolderListPanel } from '@widgets/rbms/folder/folder-list-panel'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.folders')])

    return createPageMetadata('rbms', {
        locale,
        path: FOLDERS_PATH,
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const FoldersPage = async () => {
    const user = await requireGameUser(FOLDERS_PATH)
    const queryClient = getQueryClient()
    await queryClient.prefetchQuery(foldersQueryOptions(fetchRbmsAsViewer))

    return (
        <ViewerGate key={user.id} userId={user.id} loginId={user.loginId}>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <FolderListPanel />
            </HydrationBoundary>
        </ViewerGate>
    )
}

export default FoldersPage
