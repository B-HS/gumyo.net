import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'
import { getPostEditorState } from '@entities/post/post-admin'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { POST_PREVIEW_PAGE_ID } from '@widgets/blog/post-detail/post-detail-layout.constant'
import { PostPreviewView } from '@widgets/blog/post-detail/post-preview'

export const metadata: Metadata = { title: '미리보기', robots: { index: false, follow: false } }

const DENIED_STATUSES = new Set<number>([HTTP_STATUS.UNAUTHORIZED, HTTP_STATUS.FORBIDDEN])

const loadEditorState = async (postId: number) => {
    try {
        return await getPostEditorState(postId)
    } catch (error) {
        if (isApiError(error) && DENIED_STATUSES.has(error.status)) return null
        throw error
    }
}

const PostPreviewPage = async ({ params }: PageProps<'/sites/blog/preview/[id]'>) => {
    await requireHubAdmin()

    const postId = parsePositiveInt((await params).id)
    if (postId === null) notFound()

    const editor = await loadEditorState(postId)
    if (!editor) notFound()

    return (
        <div data-slot='site-main' data-page={POST_PREVIEW_PAGE_ID} className='flex flex-1 flex-col overflow-y-clip'>
            <div data-slot='site-main-frame' className='-mb-px flex flex-1 flex-col'>
                <PostPreviewView editor={editor} />
            </div>
        </div>
    )
}

export default PostPreviewPage
