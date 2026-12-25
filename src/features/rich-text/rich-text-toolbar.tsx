'use client'

import { useEditorState, type Editor } from '@tiptap/react'
import { CirclePlay, ImagePlus, Link2, Redo2, Undo2, Unlink } from 'lucide-react'
import { useRef, useState, type FC } from 'react'
import { createEventChannel } from '@features/rich-text/create-event-channel'
import { getYoutubeEmbedSource } from '@features/rich-text/get-youtube-embed-source'
import { moveCursorAfterBlock } from '@features/rich-text/move-cursor-after-block'
import type { RichTextEditorLabels, RichTextImageUpload } from '@features/rich-text/rich-text-editor.type'
import { RichTextImageAltPopover } from '@features/rich-text/rich-text-image-alt-popover'
import { RICH_TEXT_TOGGLE_ACTIONS } from '@features/rich-text/rich-text-toggle-action.constant'
import { RichTextUrlPopover } from '@features/rich-text/rich-text-url-popover'
import { RICH_TEXT_HTTP_URL_PATTERN, RICH_TEXT_NODE_TYPE, RICH_TEXT_YOUTUBE_OPTIONS } from '@shared/lib/rich-text/rich-text.constant'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'

export type RichTextToolbarProps = {
    editor: Editor
    labels: RichTextEditorLabels
    imageUpload: RichTextImageUpload | null
    isDisabled: boolean
    onImageFiles: (files: File[]) => Promise<boolean>
}

const LINK_MARK_TYPE = 'link'

const isLinkUrl = (url: string) => RICH_TEXT_HTTP_URL_PATTERN.test(url) && URL.canParse(url)

const isTypeInSchema = ({ schema }: Editor, type: string) => type in schema.marks || type in schema.nodes

/**
 * Formatting bar of the editor. Marks and nodes missing from the schema have no button, and `onImageFiles` resolves to true when the last image is selected.
 */
export const RichTextToolbar: FC<RichTextToolbarProps> = ({ editor, labels, imageUpload, isDisabled, onImageFiles }) => {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [imageAltRequests] = useState(() => createEventChannel<void>())
    const { activeIds, allowedIds, linkUrl, isSelectionEmpty, canLink, canUndo, canRedo } = useEditorState({
        editor,
        selector: ({ editor: currentEditor }) => {
            const href: unknown = currentEditor.getAttributes(LINK_MARK_TYPE).href

            return {
                activeIds: RICH_TEXT_TOGGLE_ACTIONS.filter(({ type, attributes }) => currentEditor.isActive(type, attributes)).map(({ id }) => id),
                allowedIds: RICH_TEXT_TOGGLE_ACTIONS.filter(
                    ({ type, toggle }) => isTypeInSchema(currentEditor, type) && toggle(currentEditor.can().chain()).run(),
                ).map(({ id }) => id),
                linkUrl: currentEditor.isActive(LINK_MARK_TYPE) && typeof href === 'string' ? href : null,
                isSelectionEmpty: currentEditor.state.selection.empty,
                canLink: currentEditor.can().setMark(LINK_MARK_TYPE),
                canUndo: currentEditor.can().undo(),
                canRedo: currentEditor.can().redo(),
            }
        },
    })

    const isUploading = imageUpload?.isUploading ?? false
    const uploadingHint = isUploading ? labels.uploading : undefined
    const imageHint = imageUpload === null ? labels.uploadDisabled : uploadingHint

    const handleLinkApply = (href: string) => {
        if (isSelectionEmpty && linkUrl === null) {
            editor
                .chain()
                .focus()
                .insertContent({ type: RICH_TEXT_NODE_TYPE.TEXT, text: href, marks: [{ type: LINK_MARK_TYPE, attrs: { href } }] })
                .run()
            return
        }

        editor.chain().focus().extendMarkRange(LINK_MARK_TYPE).setLink({ href }).run()
    }

    const handleYoutubeApply = (src: string) => {
        const { width, height } = RICH_TEXT_YOUTUBE_OPTIONS
        editor.chain().focus().command(moveCursorAfterBlock).setYoutubeVideo({ src, width, height }).run()
        editor.commands.command(moveCursorAfterBlock)
    }

    const handleFilesSelect = async (files: File[]) => {
        if (await onImageFiles(files)) imageAltRequests.emit()
    }

    return (
        <EditorToolbar
            label={labels.toolbar}
            pinned={
                <>
                    <RichTextUrlPopover
                        isPinned
                        labels={labels.link}
                        icon={<Link2 aria-hidden='true' />}
                        initialUrl={linkUrl ?? ''}
                        isActive={linkUrl !== null}
                        isDisabled={isDisabled || !canLink}
                        isValidUrl={isLinkUrl}
                        onApply={handleLinkApply}
                    />
                    <EditorToolbarButton
                        label={labels.image}
                        text={labels.imageText}
                        line='start'
                        hint={imageHint}
                        isBusy={isUploading}
                        disabled={isDisabled}
                        onClick={() => fileInputRef.current?.click()}>
                        <ImagePlus aria-hidden='true' />
                    </EditorToolbarButton>
                    <FilePickerInput
                        ref={fileInputRef}
                        multiple
                        tabIndex={-1}
                        aria-label={labels.image}
                        accept={imageUpload?.mimeTypes.join(',')}
                        disabled={isDisabled || imageHint !== undefined}
                        onSelect={(files) => void handleFilesSelect(files)}
                    />
                </>
            }>
            <EditorToolbarButton
                label={labels.actions.undo}
                shortcut={{ shortcutKey: 'Z' }}
                disabled={isDisabled || !canUndo}
                onClick={() => editor.chain().focus().undo().run()}>
                <Undo2 aria-hidden='true' />
            </EditorToolbarButton>
            <EditorToolbarButton
                label={labels.actions.redo}
                shortcut={{ shortcutKey: 'Z', hasShiftModifier: true }}
                disabled={isDisabled || !canRedo}
                onClick={() => editor.chain().focus().redo().run()}>
                <Redo2 aria-hidden='true' />
            </EditorToolbarButton>
            {RICH_TEXT_TOGGLE_ACTIONS.filter(({ type }) => isTypeInSchema(editor, type)).map(({ id, Icon, shortcut, toggle }) => (
                <EditorToolbarButton
                    key={id}
                    label={labels.actions[id]}
                    shortcut={shortcut}
                    isActive={activeIds.includes(id)}
                    disabled={isDisabled || !allowedIds.includes(id)}
                    onClick={() => toggle(editor.chain().focus()).run()}>
                    <Icon aria-hidden='true' />
                </EditorToolbarButton>
            ))}
            <EditorToolbarButton
                label={labels.actions.unlink}
                disabled={isDisabled || linkUrl === null}
                onClick={() => editor.chain().focus().extendMarkRange(LINK_MARK_TYPE).unsetLink().run()}>
                <Unlink aria-hidden='true' />
            </EditorToolbarButton>
            <RichTextImageAltPopover editor={editor} labels={labels.imageAlt} openRequests={imageAltRequests} isDisabled={isDisabled} />
            {labels.youtube && isTypeInSchema(editor, RICH_TEXT_NODE_TYPE.YOUTUBE) ? (
                <RichTextUrlPopover
                    labels={labels.youtube}
                    icon={<CirclePlay aria-hidden='true' />}
                    initialUrl=''
                    isDisabled={isDisabled}
                    isValidUrl={(url) => getYoutubeEmbedSource(url) !== null}
                    onApply={handleYoutubeApply}
                />
            ) : null}
        </EditorToolbar>
    )
}
