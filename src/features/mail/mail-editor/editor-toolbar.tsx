'use client'

import { useEditorState, type Editor } from '@tiptap/react'
import {
    Bold,
    ChevronLeft,
    ChevronRight,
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
    type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { ColorPicker } from '@features/mail/mail-editor/color-picker'
import { EditorToolbarButton } from '@features/mail/mail-editor/editor-toolbar-button'
import { LinkPopover } from '@features/mail/mail-editor/link-popover'
import { REDUCED_MOTION_MEDIA_QUERY } from '@shared/constants/media-query'
import { BAR_SCROLL_CLASS } from '@shared/ui/bar-cell-class.constant'
import { FilePickerInput } from '@shared/ui/file-picker-input'

export type EditorToolbarProps = {
    editor: Editor
    onImageUpload?: (file: File) => Promise<string | null>
}

type ToolbarAction = {
    key: string
    Icon: LucideIcon
    label: string
    onClick: () => void
    isActive?: boolean
}

const SCROLL_END_TOLERANCE_PX = 1

const getScrollBehavior = () => (window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches ? 'auto' : 'smooth')

const isScrolledToEnd = (element: HTMLElement) => Math.abs(element.scrollLeft) >= element.scrollWidth - element.clientWidth - SCROLL_END_TOLERANCE_PX

export const EditorToolbar: FC<EditorToolbarProps> = ({ editor, onImageUpload }) => {
    const toolbarRef = useRef<HTMLDivElement>(null)
    const imageInputRef = useRef<HTMLInputElement>(null)
    const [isOverflowing, setIsOverflowing] = useState(false)
    const [isAtEnd, setIsAtEnd] = useState(false)
    const t = useTranslations('mail.editor')

    const syncScrollEdge = () => {
        const toolbar = toolbarRef.current
        if (!toolbar) return
        setIsOverflowing(toolbar.scrollWidth > toolbar.clientWidth)
        setIsAtEnd(isScrolledToEnd(toolbar))
    }

    const handleScrollToolbar = () => {
        const toolbar = toolbarRef.current
        const target = isAtEnd ? toolbar?.firstElementChild : toolbar?.lastElementChild
        target?.scrollIntoView({ behavior: getScrollBehavior(), block: 'nearest', inline: isAtEnd ? 'start' : 'end' })
    }

    useEffect(() => {
        const toolbar = toolbarRef.current
        if (!toolbar) return

        const resizeObserver = new ResizeObserver(() => {
            setIsOverflowing(toolbar.scrollWidth > toolbar.clientWidth)
            setIsAtEnd(isScrolledToEnd(toolbar))
        })
        resizeObserver.observe(toolbar)
        return () => resizeObserver.disconnect()
    }, [])

    const activeFormats = useEditorState({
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
            isActive: activeFormats.bold,
        },
        {
            key: 'italic',
            Icon: Italic,
            label: t('italic'),
            onClick: () => editor.chain().focus().toggleItalic().run(),
            isActive: activeFormats.italic,
        },
        {
            key: 'underline',
            Icon: Underline,
            label: t('underline'),
            onClick: () => editor.chain().focus().toggleUnderline().run(),
            isActive: activeFormats.underline,
        },
        {
            key: 'strike',
            Icon: Strikethrough,
            label: t('strike'),
            onClick: () => editor.chain().focus().toggleStrike().run(),
            isActive: activeFormats.strike,
        },
    ]

    const blockActions: ToolbarAction[] = [
        {
            key: 'align-left',
            Icon: TextAlignStart,
            label: t('alignLeft'),
            onClick: () => editor.chain().focus().setTextAlign('left').run(),
            isActive: activeFormats.alignLeft,
        },
        {
            key: 'align-center',
            Icon: TextAlignCenter,
            label: t('alignCenter'),
            onClick: () => editor.chain().focus().setTextAlign('center').run(),
            isActive: activeFormats.alignCenter,
        },
        {
            key: 'align-right',
            Icon: TextAlignEnd,
            label: t('alignRight'),
            onClick: () => editor.chain().focus().setTextAlign('right').run(),
            isActive: activeFormats.alignRight,
        },
        {
            key: 'bullet-list',
            Icon: List,
            label: t('bulletList'),
            onClick: () => editor.chain().focus().toggleBulletList().run(),
            isActive: activeFormats.bulletList,
        },
        {
            key: 'ordered-list',
            Icon: ListOrdered,
            label: t('orderedList'),
            onClick: () => editor.chain().focus().toggleOrderedList().run(),
            isActive: activeFormats.orderedList,
        },
        {
            key: 'blockquote',
            Icon: TextQuote,
            label: t('blockquote'),
            onClick: () => editor.chain().focus().toggleBlockquote().run(),
            isActive: activeFormats.blockquote,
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
        },
        {
            key: 'redo',
            Icon: Redo2,
            label: t('redo'),
            onClick: () => editor.chain().focus().redo().run(),
        },
    ]

    const renderAction = ({ key, Icon, label, onClick, isActive }: ToolbarAction) => (
        <EditorToolbarButton key={key} label={label} isActive={isActive} onClick={onClick}>
            <Icon aria-hidden='true' />
        </EditorToolbarButton>
    )

    const scrollLabel = isAtEnd ? t('scrollToolbarStart') : t('scrollToolbarEnd')
    const ScrollIcon = isAtEnd ? ChevronLeft : ChevronRight

    return (
        <>
            <div className='flex h-9 shrink-0 items-stretch border-b border-border bg-background'>
                <div
                    ref={toolbarRef}
                    role='toolbar'
                    aria-label={t('toolbar')}
                    onScroll={syncScrollEdge}
                    className={cn('flex min-w-0 flex-1', BAR_SCROLL_CLASS, isOverflowing && '[&>*:last-child]:border-e-0')}>
                    {markActions.map(renderAction)}
                    <ColorPicker editor={editor} />
                    {blockActions.map(renderAction)}
                    <LinkPopover editor={editor} />
                    <EditorToolbarButton label={t('image')} onClick={handleImageClick}>
                        <ImageIcon aria-hidden='true' />
                    </EditorToolbarButton>
                    {historyActions.map(renderAction)}
                </div>
                {isOverflowing && (
                    <EditorToolbarButton data-toolbar-scroll='' label={scrollLabel} line='start' onClick={handleScrollToolbar}>
                        <ScrollIcon aria-hidden='true' className='rtl:rotate-180' />
                    </EditorToolbarButton>
                )}
            </div>
            <FilePickerInput ref={imageInputRef} accept='image/*' onSelect={handleImageSelect} />
        </>
    )
}
