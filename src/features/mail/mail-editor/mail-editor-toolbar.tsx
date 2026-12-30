'use client'

import { useEditorState, type Editor } from '@tiptap/react'
import {
    Bold,
    ImageIcon,
    Italic,
    List,
    ListOrdered,
    Minus,
    Redo2,
    Strikethrough,
    TextAlignCenter,
    TextAlignEnd,
    TextAlignStart,
    TextQuote,
    Underline,
    Undo2,
    Unlink,
    type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, type FC } from 'react'
import { ColorPicker } from '@features/mail/mail-editor/color-picker'
import { LinkPopover } from '@features/mail/mail-editor/link-popover'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'

export type MailEditorToolbarProps = {
    editor: Editor
    onImageUpload?: (file: File) => Promise<string | null>
}

type ToolbarAction = {
    key: string
    Icon: LucideIcon
    label: string
    onClick: () => void
    isActive?: boolean
    isDisabled?: boolean
}

export const MailEditorToolbar: FC<MailEditorToolbarProps> = ({ editor, onImageUpload }) => {
    const imageInputRef = useRef<HTMLInputElement>(null)
    const t = useTranslations('mail.editor')

    const editorState = useEditorState({
        editor,
        selector: ({ editor: current }) => ({
            bold: current.isActive('bold'),
            italic: current.isActive('italic'),
            underline: current.isActive('underline'),
            strike: current.isActive('strike'),
            alignLeft: current.isActive({ textAlign: 'left' }),
            alignCenter: current.isActive({ textAlign: 'center' }),
            alignRight: current.isActive({ textAlign: 'right' }),
            bulletList: current.isActive('bulletList'),
            orderedList: current.isActive('orderedList'),
            blockquote: current.isActive('blockquote'),
            link: current.isActive('link'),
            canUndo: current.can().undo(),
            canRedo: current.can().redo(),
        }),
    })

    const handleImageSelect = async ([file]: File[]) => {
        const url = await onImageUpload?.(file)
        if (url && !editor.isDestroyed) editor.chain().focus().setImage({ src: url }).run()
    }

    const markActions: ToolbarAction[] = [
        {
            key: 'bold',
            Icon: Bold,
            label: t('bold'),
            onClick: () => editor.chain().focus().toggleBold().run(),
            isActive: editorState.bold,
        },
        {
            key: 'italic',
            Icon: Italic,
            label: t('italic'),
            onClick: () => editor.chain().focus().toggleItalic().run(),
            isActive: editorState.italic,
        },
        {
            key: 'underline',
            Icon: Underline,
            label: t('underline'),
            onClick: () => editor.chain().focus().toggleUnderline().run(),
            isActive: editorState.underline,
        },
        {
            key: 'strike',
            Icon: Strikethrough,
            label: t('strike'),
            onClick: () => editor.chain().focus().toggleStrike().run(),
            isActive: editorState.strike,
        },
    ]

    const blockActions: ToolbarAction[] = [
        {
            key: 'align-left',
            Icon: TextAlignStart,
            label: t('alignLeft'),
            onClick: () => editor.chain().focus().setTextAlign('left').run(),
            isActive: editorState.alignLeft,
        },
        {
            key: 'align-center',
            Icon: TextAlignCenter,
            label: t('alignCenter'),
            onClick: () => editor.chain().focus().setTextAlign('center').run(),
            isActive: editorState.alignCenter,
        },
        {
            key: 'align-right',
            Icon: TextAlignEnd,
            label: t('alignRight'),
            onClick: () => editor.chain().focus().setTextAlign('right').run(),
            isActive: editorState.alignRight,
        },
        {
            key: 'bullet-list',
            Icon: List,
            label: t('bulletList'),
            onClick: () => editor.chain().focus().toggleBulletList().run(),
            isActive: editorState.bulletList,
        },
        {
            key: 'ordered-list',
            Icon: ListOrdered,
            label: t('orderedList'),
            onClick: () => editor.chain().focus().toggleOrderedList().run(),
            isActive: editorState.orderedList,
        },
        {
            key: 'blockquote',
            Icon: TextQuote,
            label: t('blockquote'),
            onClick: () => editor.chain().focus().toggleBlockquote().run(),
            isActive: editorState.blockquote,
        },
        {
            key: 'horizontal-rule',
            Icon: Minus,
            label: t('horizontalRule'),
            onClick: () => editor.chain().focus().setHorizontalRule().run(),
        },
    ]

    const handleImageClick = () => imageInputRef.current?.click()

    const historyActions: ToolbarAction[] = [
        {
            key: 'undo',
            Icon: Undo2,
            label: t('undo'),
            onClick: () => editor.chain().focus().undo().run(),
            isDisabled: !editorState.canUndo,
        },
        {
            key: 'redo',
            Icon: Redo2,
            label: t('redo'),
            onClick: () => editor.chain().focus().redo().run(),
            isDisabled: !editorState.canRedo,
        },
    ]

    const unlinkAction: ToolbarAction = {
        key: 'unlink',
        Icon: Unlink,
        label: t('linkRemove'),
        onClick: () => editor.chain().focus().extendMarkRange('link').unsetLink().run(),
        isDisabled: !editorState.link,
    }

    const renderAction = ({ key, Icon, label, onClick, isActive, isDisabled }: ToolbarAction) => (
        <EditorToolbarButton key={key} label={label} isActive={isActive} disabled={isDisabled} onClick={onClick}>
            <Icon aria-hidden='true' />
        </EditorToolbarButton>
    )

    return (
        <>
            <EditorToolbar
                label={t('toolbar')}
                pinned={
                    <>
                        <LinkPopover editor={editor} />
                        <EditorToolbarButton label={t('image')} line='start' onClick={handleImageClick}>
                            <ImageIcon aria-hidden='true' />
                        </EditorToolbarButton>
                    </>
                }>
                {historyActions.map(renderAction)}
                {markActions.map(renderAction)}
                <ColorPicker editor={editor} />
                {blockActions.map(renderAction)}
                {renderAction(unlinkAction)}
            </EditorToolbar>
            <FilePickerInput ref={imageInputRef} accept='image/*' onSelect={handleImageSelect} />
        </>
    )
}
