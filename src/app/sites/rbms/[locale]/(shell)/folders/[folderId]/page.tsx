import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { requireGameUser } from '@entities/rbms/auth/game-session.server'
import { isFolderId } from '@entities/rbms/folder/folder.schema'
import { ViewerGate } from '@features/rbms/viewer-gate/viewer-gate'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { getFolderPath } from '@shared/rbms/constants/route'
import { FolderEditor } from '@widgets/rbms/folder/folder-editor'
import { loadFolder } from '@widgets/rbms/folder/load-folder.server'

type FolderPageProps = PageProps<'/sites/rbms/[locale]/folders/[folderId]'>

export const generateMetadata = async ({ params }: FolderPageProps) => {
    const [{ folderId }, locale, t] = await Promise.all([params, getLocale(), getTranslations('pages.route.folderEditor')])

    return createPageMetadata('rbms', {
        locale,
        path: getFolderPath(folderId),
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const FolderEditorPage: FC<FolderPageProps> = async ({ params }) => {
    const { folderId } = await params
    const user = await requireGameUser(getFolderPath(folderId))
    if (!isFolderId(folderId)) notFound()

    const queryClient = getQueryClient()
    const levelLabels = await loadFolder(queryClient, folderId)
    if (levelLabels === null) notFound()

    return (
        <ViewerGate key={user.id} userId={user.id} loginId={user.loginId}>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <FolderEditor key={folderId} folderId={folderId} levelLabels={levelLabels} />
            </HydrationBoundary>
        </ViewerGate>
    )
}

export default FolderEditorPage
