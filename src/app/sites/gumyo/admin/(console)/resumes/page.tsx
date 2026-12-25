import type { Metadata } from 'next'
import { resumeListQueryOptions } from '@entities/gumyo/resume-document/resume-document.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { AdminResumeList } from '@widgets/gumyo/resume-list/admin-resume-list.client'
import { adminResumeListSchema } from '@widgets/gumyo/resume-list/resume-list-query'

export const metadata: Metadata = { title: '이력서' }

export default withConsoleAccess({ section: 'admin', path: '/admin/resumes', permission: 'resume:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(adminResumeListSchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(resumeListQueryOptions('all', query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <AdminResumeList
                query={query}
                canWrite={can('resume:write')}
                canDelete={can('resume:delete')}
                canListUsers={can('user:list')}
                canOpenUsers={canOpenUsers}
            />
        </PrefetchQueries>
    )
})
