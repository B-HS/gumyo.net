import type { Metadata } from 'next'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { ImageList } from '@widgets/gumyo/image-list/image-list'
import { imageListSchema } from '@widgets/gumyo/image-list/image-list-query'

export const metadata: Metadata = { title: '이미지' }

export default withConsoleAccess({ section: 'admin', path: '/admin/blog/images', permission: 'image:read' }, ({ can, searchParams }) => (
    <ImageList query={parseListQuery(imageListSchema, searchParams)} canDelete={can('image:delete')} canOpenUsers={can('user:get')} />
))
