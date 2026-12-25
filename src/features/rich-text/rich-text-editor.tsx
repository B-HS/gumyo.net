'use client'

import { findChildren } from '@tiptap/core'
import { FileHandler } from '@tiptap/extension-file-handler'
import { EditorContent, useEditor } from '@tiptap/react'
import { useEffect, useEffectEvent, useImperativeHandle, useState, type FC, type ReactNode, type Ref } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import { createEventChannel } from '@features/rich-text/create-event-channel'
import { moveCursorAfterBlock } from '@features/rich-text/move-cursor-after-block'
import { hasPastedContent, keepAllowedImages } from '@features/rich-text/pasted-html'
import type { RichTextEditorLabels, RichTextImageUpload } from '@features/rich-text/rich-text-editor.type'
import { createRichTextHeadingView } from '@features/rich-text/rich-text-heading-view'
import { RichTextStatusBar } from '@features/rich-text/rich-text-status-bar'
import { RichTextToolbar } from '@features/rich-text/rich-text-toolbar'
import { PROSE_CLASS_NAME } from '@shared/constants/prose-class-name'
import { toPlainDocument, type RichTextDocument } from '@shared/lib/rich-text/rich-text-document'
import type { RichTextPolicy } from '@shared/lib/rich-text/rich-text-policy'
import { RICH_TEXT_NODE_TYPE } from '@shared/lib/rich-text/rich-text.constant'
import { LoadingRegion } from '@shared/ui/loading-region'

export type RichTextEditorHandle = { focus: () => void }

export type RichTextEditorProps = {
    /** Moves the focus to the body, such as after a failed check. */
    ref?: Ref<RichTextEditorHandle>
    content: RichTextDocument
    label: string
    labels: RichTextEditorLabels
    policy: RichTextPolicy
    imageUpload: RichTextImageUpload | null
    isDisabled?: boolean
    isInvalid?: boolean
    describedBy?: string
    note?: ReactNode
    onChange: (document: RichTextDocument) => void
}

type ReceivedFiles = { files: File[]; html?: string; position: number | null }

const EMPTY_IMAGE_ALT = ''
const PASTE_META = 'paste'
const EDITOR_CLASS_NAME = 'flex min-h-0 min-w-0 flex-1 flex-col bg-card'
const BODY_CLASS_NAME = 'flex min-h-0 flex-1 flex-col bg-background'
const CONTENT_CLASS_NAME = cn(
    PROSE_CLASS_NAME,
    'min-h-96 px-3.5 py-3 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring',
    '[&_.ProseMirror-selectednode]:outline-1 [&_.ProseMirror-selectednode]:-outline-offset-1 [&_.ProseMirror-selectednode]:outline-ring',
)

const getRejectReason = (file: File, imageCount: number, { mimeTypes, maxBytes }: RichTextImageUpload, { maxImages = Infinity }: RichTextPolicy) => {
    if (!mimeTypes.includes(file.type)) return 'type'
    if (file.size > maxBytes) return 'size'
    return imageCount >= maxImages ? 'count' : null
}

/**
 * Tiptap editor of a post body. It reads `content` and `policy` once, and `onChange` receives a plain copy of the document.
 * `note` is the strip between the body and the counts, for a hint or an error that `describedBy` points to.
 */
export const RichTextEditor: FC<RichTextEditorProps> = ({
    ref,
    content,
    label,
    labels,
    policy,
    imageUpload,
    isDisabled = false,
    isInvalid = false,
    describedBy,
    note,
    onChange,
}) => {
    const [receivedFiles] = useState(() => createEventChannel<ReceivedFiles>())
    const [extensions] = useState(() => [
        ...policy.extensions,
        createRichTextHeadingView(policy.headingTags),
        FileHandler.configure({
            onPaste: (_editor, files, html) => receivedFiles.emit({ files, html, position: null }),
            onDrop: (_editor, files, position) => receivedFiles.emit({ files, position }),
        }),
    ])
    const editor = useEditor({
        extensions,
        content,
        immediatelyRender: false,
        editorProps: {
            attributes: {
                'role': 'textbox',
                'aria-multiline': 'true',
                'aria-label': label,
                'aria-invalid': String(isInvalid),
                'aria-readonly': String(isDisabled),
                ...(describedBy && { 'aria-describedby': describedBy }),
                'class': CONTENT_CLASS_NAME,
            },
            transformPastedHTML: (html) => keepAllowedImages(html, policy.resolveImageSource),
        },
        onUpdate: ({ editor: updatedEditor, transaction }) => {
            if (transaction.getMeta(PASTE_META)) updatedEditor.commands.command(moveCursorAfterBlock)
            if (transaction.docChanged) onChange(toPlainDocument(updatedEditor.getJSON()))
        },
    })

    useImperativeHandle(ref, () => ({ focus: () => void editor?.commands.focus() }), [editor])

    const findImages = () => (editor ? findChildren(editor.state.doc, ({ type }) => type.name === RICH_TEXT_NODE_TYPE.IMAGE) : [])

    const insertImage = async (file: File, position: number | null, shouldFocusEditor: boolean) => {
        if (!imageUpload || !editor || editor.isDestroyed) return null

        const rejectReason = getRejectReason(file, findImages().length, imageUpload, policy)

        if (rejectReason) {
            imageUpload.onReject(rejectReason)
            return null
        }

        const source = await imageUpload.upload(file)

        if (source === null || editor.isDestroyed) return null

        const attributes = { src: source, alt: EMPTY_IMAGE_ALT }
        const chain = shouldFocusEditor ? editor.chain().focus() : editor.chain()
        const isInserted =
            position === null
                ? chain.command(moveCursorAfterBlock).setImage(attributes).run()
                : chain
                      .insertContentAt(Math.min(position, editor.state.doc.content.size), { type: RICH_TEXT_NODE_TYPE.IMAGE, attrs: attributes })
                      .run()

        if (shouldFocusEditor) editor.commands.command(moveCursorAfterBlock)

        return isInserted ? source : null
    }

    const insertImages = (files: File[], position: number | null, shouldFocusEditor: boolean) =>
        files.reduce<Promise<string | null>>(async (previousInsert, file) => {
            const previousSource = await previousInsert

            return (await insertImage(file, previousSource === null ? position : null, shouldFocusEditor)) ?? previousSource
        }, Promise.resolve(null))

    const insertImagesAndSelectLast = async (files: File[]) => {
        const lastSource = await insertImages(files, null, false)

        if (!editor || editor.isDestroyed || lastSource === null) return false

        const insertedImage = findImages().findLast(({ node }) => node.attrs.src === lastSource)

        return insertedImage !== undefined && editor.commands.setNodeSelection(insertedImage.pos)
    }

    const handleReceivedFiles = useEffectEvent(({ files, html, position }: ReceivedFiles) => {
        if (isDisabled || (html && hasPastedContent(html, policy.resolveImageSource))) return

        void insertImages(files, position, true)
    })

    useEffect(() => receivedFiles.subscribe((received) => handleReceivedFiles(received)), [receivedFiles])

    useEffect(() => {
        editor?.setEditable(!isDisabled, false)
    }, [editor, isDisabled])

    if (!editor) {
        return (
            <div data-slot='rich-text-editor' className={EDITOR_CLASS_NAME}>
                <LoadingRegion label={labels.loading} className='flex min-h-0 flex-1 flex-col'>
                    <div className='h-9 shrink-0 border-b border-border bg-muted/30' />
                    <div className={cn(BODY_CLASS_NAME, 'min-h-96')} />
                </LoadingRegion>
                {note}
                <div className='h-8 shrink-0 border-t border-border bg-muted/20' />
            </div>
        )
    }

    return (
        <div data-slot='rich-text-editor' className={EDITOR_CLASS_NAME}>
            <RichTextToolbar
                editor={editor}
                labels={labels}
                imageUpload={imageUpload}
                isDisabled={isDisabled}
                onImageFiles={insertImagesAndSelectLast}
            />
            <VirtualScroll mode='container' className={BODY_CLASS_NAME} viewportClassName='relative flex min-h-0 flex-1 flex-col'>
                <EditorContent editor={editor} className='flex shrink-0 grow flex-col *:grow' />
            </VirtualScroll>
            <div role='status' className='shrink-0'>
                {imageUpload?.isUploading ? (
                    <p className='border-t border-border px-3.5 py-2 text-2xs leading-relaxed text-muted-foreground'>{labels.uploading}</p>
                ) : null}
            </div>
            {note}
            <RichTextStatusBar editor={editor} policy={policy} labels={labels.status} />
        </div>
    )
}
