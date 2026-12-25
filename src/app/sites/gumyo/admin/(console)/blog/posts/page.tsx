import type { Metadata } from 'next'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PostList } from '@widgets/gumyo/post-list/post-list'
import { postListSchema } from '@widgets/gumyo/post-list/post-list-query'

export const metadata: Metadata = { title: '글' }

export default withConsoleAccess({ section: 'admin', path: '/admin/blog/posts', permission: 'post:read' }, ({ can, searchParams }) => (
    <PostList query={parseListQuery(postListSchema, searchParams)} canManage={can('post:write') && can('post:delete')} />
))
