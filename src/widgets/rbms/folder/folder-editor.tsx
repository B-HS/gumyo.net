'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { folderQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { PageFrame } from '@features/app-shell/page-frame'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { Link } from '@shared/i18n/navigation'
import { FOLDERS_PATH } from '@shared/rbms/constants/route'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { FolderEditorWorkspace } from '@widgets/rbms/folder/folder-editor-workspace'
import type { FolderLevelLabels } from '@widgets/rbms/folder/pick-level-labels'

type FolderEditorProps = { folderId: string; levelLabels: FolderLevelLabels }

export const FolderEditor: FC<FolderEditorProps> = ({ folderId, levelLabels }) => {
    const t = useTranslations('browse.folder')
    const tShared = useTranslations('pages.shared')
    const queryClient = useQueryClient()
    const { data: folder, error, refetch } = useQuery(folderQueryOptions(folderId))

    if (folder !== undefined)
        return (
            <FolderEditorWorkspace
                folder={folder}
                levelLabels={levelLabels}
                onReload={() => queryClient.fetchQuery({ ...folderQueryOptions(folderId), staleTime: 0, networkMode: 'always' })}
            />
        )

    const isMissing = isApiError(error) && error.status === HTTP_STATUS.NOT_FOUND

    return (
        <PageFrame title={t('pageTitle')}>
            {error === null ? <ListSkeleton variant='double' label={tShared('loading')} /> : null}
            {isMissing ? (
                <NotFoundNotice headingTag='h2' title={t('notFoundTitle')} description={t('notFoundDescription')}>
                    <Button asChild>
                        <Link href={FOLDERS_PATH}>{t('notFoundAction')}</Link>
                    </Button>
                </NotFoundNotice>
            ) : null}
            {error !== null && !isMissing ? <RbmsLoadError variant='page' title={t('loadError')} onRetry={refetch} /> : null}
        </PageFrame>
    )
}
