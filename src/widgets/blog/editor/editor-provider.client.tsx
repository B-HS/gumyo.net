'use client'

import { type FC, type PropsWithChildren, useRef, useState } from 'react'
import { FormProvider } from 'react-hook-form'
import type { CategoryItem } from '@entities/category/category.schema'
import type { TagItem } from '@entities/tag/tag.schema'
import type { EditorMode, EditorSession, EditorSnapshot } from '@features/blog/editor/editor.type'
import { EDITOR_HANDOFF_STORE } from '@features/blog/editor/editor-handoff-store'
import { EditorSessionContext } from '@features/blog/editor/editor-session-context'
import { useEditorForm } from '@features/blog/editor/use-editor-form'
import type { BodyEditorHandle } from '@features/blog/markdown-editor/markdown-editor.type'
import { useEditorController } from '@widgets/blog/editor/use-editor-controller'
import { useEditorImages } from '@widgets/blog/editor/use-editor-images'
import { useEditorTaxonomy } from '@widgets/blog/editor/use-editor-taxonomy'

export type EditorProviderProps = PropsWithChildren<{
    snapshot: EditorSnapshot
    categories: readonly CategoryItem[]
    tags: readonly TagItem[]
    previewNow: string
}>

/**
 * Holds the form and the session of one editor. It keeps the first `snapshot`, so a refresh of the page does not replace the input.
 * Leaving with unsaved input is asked about by the screen, from `isDirty`, `isSaving` and `operation`.
 */
export const EditorProvider: FC<EditorProviderProps> = ({ snapshot, categories, tags, previewNow, children }) => {
    const bodyEditorRef = useRef<BodyEditorHandle | null>(null)

    const [initialSnapshot] = useState(snapshot)
    const [mode] = useState<EditorMode>(() => (snapshot.saved.postId === null ? 'create' : 'edit'))
    const [handoff] = useState(() => (snapshot.saved.postId === null ? null : EDITOR_HANDOFF_STORE.peek(snapshot.saved.postId, Date.now())))

    const form = useEditorForm(handoff?.values ?? initialSnapshot.values)
    const controller = useEditorController({ form, mode, initialSnapshot, handoff })
    const taxonomy = useEditorTaxonomy({
        categories,
        tags,
        categoryRefs: initialSnapshot.categoryRefs,
        tagRefs: initialSnapshot.tagRefs,
        onBeforeRevalidate: controller.writeHandoff,
    })
    const images = useEditorImages()

    const session: EditorSession = {
        ...controller,
        ...taxonomy,
        ...images,
        mode,
        commentCount: initialSnapshot.commentCount,
        previewNow,
        bodyImages: initialSnapshot.bodyImages,
        bodyEditorRef,
    }

    return (
        <FormProvider {...form}>
            <EditorSessionContext value={session}>{children}</EditorSessionContext>
        </FormProvider>
    )
}
