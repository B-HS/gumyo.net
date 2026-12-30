'use client'

import { Color, TextStyle } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import { Placeholder } from '@tiptap/extensions'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, type FC } from 'react'
import { MailEditorToolbar } from '@features/mail/mail-editor/mail-editor-toolbar'
import { ResizableImage } from '@features/mail/mail-editor/resizable-image'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type MailEditorProps = {
    defaultValue?: string
    replacementContent?: string
    onChange: (html: string) => void
    placeholder?: string
    onImageUpload?: (file: File) => Promise<string | null>
}

const IMAGE_MIME_PREFIX = 'image/'
const EDITOR_CLASS_NAME = 'tiptap-editor prose prose-sm max-w-none flex-1 px-4 py-3 outline-none'

const isImage = ({ type }: Pick<File, 'type'>) => type.startsWith(IMAGE_MIME_PREFIX)

export const MailEditor: FC<MailEditorProps> = ({ defaultValue = '', replacementContent, onChange, placeholder = '', onImageUpload }) => {
    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                link: {
                    openOnClick: false,
                    autolink: true,
                    HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
                },
            }),
            ResizableImage,
            TextAlign.configure({ types: ['heading', 'paragraph'] }),
            TextStyle,
            Color,
            Placeholder.configure({ placeholder }),
        ],
        content: defaultValue,
        onUpdate: ({ editor: updatedEditor }) => onChange(updatedEditor.getHTML()),
        editorProps: {
            attributes: { class: EDITOR_CLASS_NAME },
            handleDrop: (view, event, _slice, moved) => {
                const file = event.dataTransfer?.files[0]
                if (moved || !onImageUpload || !file || !isImage(file)) return false

                event.preventDefault()
                void onImageUpload(file).then((url) => {
                    if (!url || view.isDestroyed) return
                    const position = view.posAtCoords({ left: event.clientX, top: event.clientY })
                    if (!position) return
                    view.dispatch(view.state.tr.insert(position.pos, view.state.schema.nodes.image.create({ src: url })))
                })
                return true
            },
            handlePaste: (view, event) => {
                if (!onImageUpload) return false

                const file = Array.from(event.clipboardData?.items ?? [])
                    .find((item) => isImage(item) && item.getAsFile() !== null)
                    ?.getAsFile()
                if (!file) return false

                event.preventDefault()
                void onImageUpload(file).then((url) => {
                    if (!url || view.isDestroyed) return
                    view.dispatch(view.state.tr.replaceSelectionWith(view.state.schema.nodes.image.create({ src: url })))
                })
                return true
            },
        },
    })

    useEffect(() => {
        if (!editor || replacementContent === undefined) return
        editor.commands.setContent(replacementContent, { emitUpdate: false })
    }, [editor, replacementContent])

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            {editor && <MailEditorToolbar editor={editor} onImageUpload={onImageUpload} />}
            <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
                <EditorContent editor={editor} className='flex min-w-0 grow [&_.tiptap]:min-w-0 [&_.tiptap]:flex-1' />
            </ScrollFrame>
        </div>
    )
}
