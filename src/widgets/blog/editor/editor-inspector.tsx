'use client'

import type { FC } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import { EditorCategoryField } from '@features/blog/editor/editor-category-field.client'
import { EditorImageUploadButton } from '@features/blog/editor/editor-image-upload-button.client'
import { EDITOR_LAYOUT_CLASS } from '@features/blog/editor/editor-layout-class.constant'
import { EditorPublishActions } from '@features/blog/editor/editor-publish-actions.client'
import { EditorPublishFields } from '@features/blog/editor/editor-publish-fields.client'
import { EditorTagField } from '@features/blog/editor/editor-tag-field.client'
import { EditorVisibilityFields } from '@features/blog/editor/editor-visibility-fields.client'
import { ImageLibraryGrid } from '@features/blog/editor/image-library-grid'
import { useEditorSession } from '@features/blog/editor/use-editor-session'
import { EDITOR_SCROLL_CLASS } from '@features/blog/markdown-editor/markdown-editor.constant'
import { Section } from '@shared/ui/section'
import { EditorPostInfoSection } from '@widgets/blog/editor/editor-post-info-section.client'

const SECTION_CLASS_NAME = 'border-b-0'

export const EditorInspector: FC = () => {
    const { images, uploadingImages, imageListState, retryImageList, deleteImage, bodyEditorRef } = useEditorSession()

    return (
        <VirtualScroll mode='container' className={cn('flex-1', EDITOR_SCROLL_CLASS.ROOT)} viewportClassName={EDITOR_SCROLL_CLASS.VIEWPORT}>
            <div data-slot='editor-inspector' className={EDITOR_LAYOUT_CLASS.INSPECTOR_GRID}>
                <Section eyebrow='01' title='분류' className={SECTION_CLASS_NAME} contentClassName='gap-4 p-3.5'>
                    <EditorCategoryField />
                    <EditorTagField />
                </Section>
                <Section eyebrow='02' title='공개 설정' className={SECTION_CLASS_NAME}>
                    <EditorPublishFields />
                    <EditorVisibilityFields />
                    <EditorPublishActions />
                </Section>
                <Section eyebrow='03' title='이미지' end={<EditorImageUploadButton />} className={SECTION_CLASS_NAME}>
                    <ImageLibraryGrid
                        images={images}
                        uploadingImages={uploadingImages}
                        state={imageListState}
                        onRetry={retryImageList}
                        onInsert={(markdown) => bodyEditorRef.current?.insertBlock(markdown)}
                        onDelete={deleteImage}
                    />
                </Section>
                <EditorPostInfoSection className={SECTION_CLASS_NAME} />
            </div>
        </VirtualScroll>
    )
}
