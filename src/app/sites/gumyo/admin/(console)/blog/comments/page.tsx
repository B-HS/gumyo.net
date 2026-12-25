import type { Metadata } from 'next'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { CommentList } from '@widgets/gumyo/comment-list/comment-list'
import { commentListSchema } from '@widgets/gumyo/comment-list/comment-list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'

export const metadata: Metadata = { title: '댓글' }

export default withConsoleAccess({ section: 'admin', path: '/admin/blog/comments', permission: 'comment:read' }, ({ can, searchParams }) => (
    <CommentList
        query={parseListQuery(commentListSchema, searchParams)}
        canManage={can('comment:write') && can('comment:delete')}
        canReadPosts={can('post:read')}
        canListUsers={can('user:list')}
        canOpenUsers={can('user:get')}
    />
))
