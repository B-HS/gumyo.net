import type { Metadata } from 'next'
import { resumeQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { OwnResumeEditor } from '@widgets/gumyo/resume-editor/own-resume-editor.client'

const LIST_PATH = '/manage/resume'

export const metadata: Metadata = { title: '이력서' }

const ResumePage = withConsoleAccess<{ resumeId: string }>(
    { section: 'manage', path: '/manage/resume/[resumeId]' },
    ({ can, params, searchParams }) => {
        const resumeId = parsePositiveInt(params.resumeId)
        const listSearch = createSearch(Object.fromEntries(new URLSearchParams(readFirstParam(searchParams.list))))

        return (
            <PrefetchQueries
                load={async (queryClient) => {
                    if (resumeId !== null) await queryClient.prefetchQuery(resumeQueryOptions('own', resumeId, fetchAsViewer))
                }}>
                <OwnResumeEditor resumeId={resumeId} listHref={`${LIST_PATH}${listSearch}`} isSiteOwner={can('resume:write')} />
            </PrefetchQueries>
        )
    },
)

export default ResumePage
