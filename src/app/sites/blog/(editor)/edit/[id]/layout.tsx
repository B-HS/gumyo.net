import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'
import { parsePostId } from '@entities/post/parse-post-id'
import { getPostEditorState } from '@entities/post/post-admin'

const EditLayout: FC<LayoutProps<'/sites/blog/edit/[id]'>> = async ({ children, params }) => {
    await requireHubAdmin()

    const postId = parsePostId((await params).id)
    if (postId === null || !(await getPostEditorState(postId))) notFound()

    return children
}

export default EditLayout
