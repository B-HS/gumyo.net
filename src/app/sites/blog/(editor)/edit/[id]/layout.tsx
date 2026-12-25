import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'
import { getPostEditorState } from '@entities/post/post-admin'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'

const EditLayout: FC<LayoutProps<'/sites/blog/edit/[id]'>> = async ({ children, params }) => {
    await requireHubAdmin()

    const postId = parsePositiveInt((await params).id)
    if (postId === null || !(await getPostEditorState(postId))) notFound()

    return children
}

export default EditLayout
