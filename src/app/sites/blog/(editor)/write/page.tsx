import type { Metadata } from 'next'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'
import { getCategoryList } from '@entities/category/category'
import { getAdminTagList } from '@entities/tag/tag'
import { createEditorSnapshot } from '@features/blog/editor/create-editor-snapshot'
import { EditorWorkspace } from '@widgets/blog/editor/editor-workspace'

export const metadata: Metadata = { title: '새 글', robots: { index: false, follow: false } }

const WritePage = async () => {
    await requireHubAdmin()

    const [categories, tags] = await Promise.all([getCategoryList(), getAdminTagList()])

    return <EditorWorkspace snapshot={createEditorSnapshot(null)} categories={categories} tags={tags} previewNow={new Date().toISOString()} />
}

export default WritePage
