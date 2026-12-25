import type { Metadata } from 'next'
import { z } from 'zod'
import { folderTreeQueryOptions } from '@entities/drive/drive.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery, textParam } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { FolderBrowser } from '@widgets/gumyo/folder-browser/folder-browser.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '폴더' }

const folderBrowserSchema = z.object({ folderId: textParam })

export default withConsoleAccess({ section: 'manage', path: '/manage/drive/folders' }, ({ viewer, searchParams }) => {
    const { folderId } = parseListQuery(folderBrowserSchema, searchParams)
    const userId = viewer.user.id

    return (
        <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(folderTreeQueryOptions(userId, fetchAsViewer))}>
            <FolderBrowser userId={userId} folderId={folderId} />
        </PrefetchQueries>
    )
})
