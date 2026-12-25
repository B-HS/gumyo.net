import type { Metadata } from 'next'
import { resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { AdminResumeViewer } from '@widgets/gumyo/resume-editor/admin-resume-viewer.client'

const LIST_PATH = '/admin/resumes'

export const metadata: Metadata = { title: '이력서' }

export default withConsoleAccess<{ resumeId: string }>(
    { section: 'admin', path: '/admin/resumes/[resumeId]', permission: 'resume:read' },
    ({ can, params, searchParams }) => {
        const resumeId = parsePositiveInt(params.resumeId)
        const listSearch = createSearch(Object.fromEntries(new URLSearchParams(readFirstParam(searchParams.list))))

        return (
            <PrefetchQueries
                load={async (queryClient) => {
                    if (resumeId !== null) await queryClient.prefetchQuery(resumeQueryOptions('all', resumeId, fetchAsViewer))
                }}>
                <AdminResumeViewer
                    resumeId={resumeId}
                    listHref={`${LIST_PATH}${listSearch}`}
                    canWrite={can('resume:write')}
                    canDelete={can('resume:delete')}
                    canOpenUsers={can('user:get')}
                />
            </PrefetchQueries>
        )
    },
)
