import type { Metadata } from 'next'
import { resumeListQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { OwnResumeList } from '@widgets/gumyo/resume-list/own-resume-list.client'
import { ownResumeListSchema } from '@widgets/gumyo/resume-list/resume-list-query'

export const metadata: Metadata = { title: '이력서' }

export default withConsoleAccess({ section: 'manage', path: '/manage/resume' }, ({ searchParams }) => {
    const query = parseListQuery(ownResumeListSchema, searchParams)

    return (
        <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(resumeListQueryOptions('own', query, fetchAsViewer))}>
            <OwnResumeList query={query} />
        </PrefetchQueries>
    )
})
