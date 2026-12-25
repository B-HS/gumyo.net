import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'
import { getCategoryList } from '@entities/category/category'
import { getPostEditorState } from '@entities/post/post-admin'
import { getAdminTagList } from '@entities/tag/tag'
import { createEditorSnapshot } from '@features/blog/editor/create-editor-snapshot'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { EditorWorkspace } from '@widgets/blog/editor/editor-workspace'

export const metadata: Metadata = { title: '글 수정', robots: { index: false, follow: false } }

const EditPage: FC<PageProps<'/sites/blog/edit/[id]'>> = async ({ params }) => {
    await requireHubAdmin()

    const postId = parsePositiveInt((await params).id)
    if (postId === null) notFound()

    const [editorState, categories, tags] = await Promise.all([getPostEditorState(postId), getCategoryList(), getAdminTagList()])
    if (!editorState) notFound()

    return <EditorWorkspace snapshot={createEditorSnapshot(editorState)} categories={categories} tags={tags} previewNow={new Date().toISOString()} />
}

export default EditPage
