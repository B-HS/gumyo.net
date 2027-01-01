'use client'

import { Bold, Bookmark, ImagePlus, Italic, Link2, Redo2, SquareCode, Strikethrough, Undo2 } from 'lucide-react'
import { useImperativeHandle, useRef, useState, type FC, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from 'react'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { cn } from '@sharpening/core/lib/cn'
import { BLOG_IMAGE_FILE_RULE, type UploadedBlogImage } from '@entities/blog-image/blog-image.schema'
import { ArticlePickerDialog } from '@features/article-picker/article-picker-dialog.client'
import { useImageUpload } from '@features/blog/editor/use-image-upload'
import { createBlockInsertion } from '@features/blog/markdown-editor/create-block-insertion'
import { createCardInsertion } from '@features/blog/markdown-editor/create-card-insertion'
import { createLinkMarkdown } from '@features/blog/markdown-editor/create-link-markdown'
import { detectMarkdownStyle } from '@features/blog/markdown-editor/detect-markdown-style'
import type { MarkdownMarker } from '@features/blog/markdown-editor/find-markdown-spans'
import { getChangedRangeEnd } from '@features/blog/markdown-editor/get-changed-range-end'
import { getTextPlace } from '@features/blog/markdown-editor/get-text-place'
import { EDITOR_SCROLL_CLASS, EMPTY_MARKDOWN_STYLES } from '@features/blog/markdown-editor/markdown-editor.constant'
import type { BodyEditorHandle, MarkdownStyles } from '@features/blog/markdown-editor/markdown-editor.type'
import { readSlashQuery } from '@features/blog/markdown-editor/read-slash-query'
import { replaceSelection } from '@features/blog/markdown-editor/replace-selection'
import { toEditorContent } from '@features/blog/markdown-editor/to-editor-content'
import { toggleCodeFence } from '@features/blog/markdown-editor/toggle-code-fence'
import { toggleMarkdownWrap } from '@features/blog/markdown-editor/toggle-markdown-wrap'
import { useContentEditable } from '@features/blog/markdown-editor/use-content-editable'
import { useEditorHistory } from '@features/blog/markdown-editor/use-editor-history'
import { useKeyboardHandler } from '@features/blog/markdown-editor/use-keyboard-handler'
import { CountText } from '@shared/ui/count-text'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { EditorToolbarButton } from '@shared/ui/editor-toolbar-button'
import { FilePickerInput } from '@shared/ui/file-picker-input'
import { type KeyHandler, TypingMenu, type TypingQuery } from '@shared/ui/typing-menu'

export type MarkdownEditorProps = {
    id: string
    value: string
    onChange: (value: string) => void
    isInvalid?: boolean
    describedBy?: string
    /** Takes the place of the format name in the status bar. */
    error?: ReactNode
    uploadImage: (file: File) => Promise<UploadedBlogImage>
    handleRef?: Ref<BodyEditorHandle>
}

const BODY_PLACEHOLDER = '마크다운으로 본문을 쓰세요'
const FORMAT_NAME = 'MARKDOWN · GFM'
const IMAGE_ACCEPT = BLOG_IMAGE_FILE_RULE.mimeTypes.join(',')
const BODY_TEXT_CLASS = 'font-mono text-sm leading-relaxed max-md:text-base'

const QUOTE_COMMAND = { id: 'quote', label: '내 북마크에서 인용하기', Icon: Bookmark }

const listCommands = (text: string) => (QUOTE_COMMAND.label.replaceAll(' ', '').includes(text) ? [QUOTE_COMMAND] : [])

const keepBodySelection = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault()

export const MarkdownEditor: FC<MarkdownEditorProps> = ({ id, value, onChange, isInvalid = false, describedBy, error, uploadImage, handleRef }) => {
    const menuKeyHandlerRef = useRef<KeyHandler | null>(null)

    const [styles, setStyles] = useState<MarkdownStyles>(EMPTY_MARKDOWN_STYLES)
    const [slashQuery, setSlashQuery] = useState<(TypingQuery & { to: number }) | null>(null)
    const [isPickerOpen, setIsPickerOpen] = useState(false)
    const [initialContent] = useState(() => toEditorContent(value))
    const history = useEditorHistory(value)
    const {
        editorRef,
        isComposingRef,
        readText,
        readSelection,
        applyEdit,
        restoreFocus,
        handleInput,
        handleCaretMove,
        handleBlur,
        handlePaste,
        handleCompositionStart,
        handleCompositionEnd,
    } = useContentEditable({
        value,
        onChange,
        history,
        onCaretChange: (text, selection) => {
            const root = editorRef.current
            const query = readSlashQuery(text, selection)
            setStyles(detectMarkdownStyle(text, selection.start))
            setSlashQuery(root && query ? { ...query, ...getTextPlace(root, query.from) } : null)
        },
    })

    const lineCount = value ? value.split('\n').length : 0

    const applyWrap = (marker: MarkdownMarker) => applyEdit(toggleMarkdownWrap(readText(), readSelection(), marker))

    const handleBold = () => applyWrap('**')
    const handleItalic = () => applyWrap('*')
    const handleStrikethrough = () => applyWrap('~~')
    const handleCodeBlock = () => applyEdit(toggleCodeFence(readText(), readSelection()))
    const handleLink = () => applyEdit(createLinkMarkdown(readText(), readSelection()))

    const restoreHistoryEntry = (entry: string | null) => {
        if (entry === null) return

        const caret = getChangedRangeEnd(readText(), entry)
        applyEdit({ text: entry, selection: { start: caret, end: caret } }, { shouldRecord: false })
    }

    const handleUndo = () => restoreHistoryEntry(history.undo())
    const handleRedo = () => restoreHistoryEntry(history.redo())

    const insertBlock = (markdown: string) => applyEdit(createBlockInsertion(readText(), readSelection().end, markdown), { shouldFocus: false })

    const { fileInputRef, isUploading, handleImageButtonClick, handleFilesSelect } = useImageUpload({
        readText,
        readSelection,
        applyEdit,
        uploadImage,
    })
    const { handleKeyDown } = useKeyboardHandler({
        isComposingRef,
        readText,
        readSelection,
        applyEdit,
        onUndo: handleUndo,
        onRedo: handleRedo,
        onBold: handleBold,
        onItalic: handleItalic,
        onStrikethrough: handleStrikethrough,
    })
    const openPicker = () => {
        readSelection()
        setIsPickerOpen(true)
    }

    const handleCommandSelect = (_id: string, { from, to }: { from: number; to: number }) => {
        applyEdit(replaceSelection(readText(), { start: from, end: to }, ''))
        openPicker()
    }

    const handleBodyKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!isComposingRef.current && menuKeyHandlerRef.current?.(event.nativeEvent)) {
            event.preventDefault()
            return
        }
        handleKeyDown(event)
    }

    const handleBodyBlur = () => {
        setSlashQuery(null)
        handleBlur()
    }

    useImperativeHandle(handleRef, () => ({ insertBlock, focus: () => editorRef.current?.focus() }))

    return (
        <div data-slot='markdown-editor' className='flex min-h-0 flex-1 flex-col'>
            <FilePickerInput
                ref={fileInputRef}
                accept={IMAGE_ACCEPT}
                aria-label='본문에 넣을 이미지 선택'
                disabled={isUploading}
                onSelect={handleFilesSelect}
            />
            <EditorToolbar
                label='본문 서식'
                pinned={
                    <>
                        <EditorToolbarButton
                            label='링크'
                            line='start'
                            isWide
                            isActive={styles.isLink}
                            onMouseDown={keepBodySelection}
                            onClick={handleLink}>
                            <Link2 aria-hidden='true' />
                        </EditorToolbarButton>
                        <EditorToolbarButton
                            label='이미지'
                            text='이미지'
                            line='start'
                            isBusy={isUploading}
                            onMouseDown={keepBodySelection}
                            onClick={handleImageButtonClick}>
                            <ImagePlus aria-hidden='true' />
                        </EditorToolbarButton>
                    </>
                }>
                <EditorToolbarButton
                    label='실행 취소'
                    shortcut={{ shortcutKey: 'Z' }}
                    disabled={!history.canUndo}
                    onMouseDown={keepBodySelection}
                    onClick={handleUndo}>
                    <Undo2 aria-hidden='true' />
                </EditorToolbarButton>
                <EditorToolbarButton
                    label='다시 실행'
                    shortcut={{ shortcutKey: 'Z', hasShiftModifier: true }}
                    disabled={!history.canRedo}
                    onMouseDown={keepBodySelection}
                    onClick={handleRedo}>
                    <Redo2 aria-hidden='true' />
                </EditorToolbarButton>
                <EditorToolbarButton
                    label='굵게'
                    shortcut={{ shortcutKey: 'B' }}
                    isActive={styles.isBold}
                    onMouseDown={keepBodySelection}
                    onClick={handleBold}>
                    <Bold aria-hidden='true' />
                </EditorToolbarButton>
                <EditorToolbarButton
                    label='기울임'
                    shortcut={{ shortcutKey: 'I' }}
                    isActive={styles.isItalic}
                    onMouseDown={keepBodySelection}
                    onClick={handleItalic}>
                    <Italic aria-hidden='true' />
                </EditorToolbarButton>
                <EditorToolbarButton
                    label='취소선'
                    shortcut={{ shortcutKey: 'D' }}
                    isActive={styles.isStrikethrough}
                    onMouseDown={keepBodySelection}
                    onClick={handleStrikethrough}>
                    <Strikethrough aria-hidden='true' />
                </EditorToolbarButton>
                <EditorToolbarButton label='코드 블록' isActive={styles.isCode} onMouseDown={keepBodySelection} onClick={handleCodeBlock}>
                    <SquareCode aria-hidden='true' />
                </EditorToolbarButton>
                <EditorToolbarButton label={QUOTE_COMMAND.label} onMouseDown={keepBodySelection} onClick={openPicker}>
                    <Bookmark aria-hidden='true' />
                </EditorToolbarButton>
            </EditorToolbar>
            <VirtualScroll
                mode='container'
                className={cn('flex-1 bg-background', EDITOR_SCROLL_CLASS.ROOT)}
                viewportClassName={EDITOR_SCROLL_CLASS.VIEWPORT}>
                <div className='relative flex min-h-96 shrink-0 grow flex-col lg:min-h-0'>
                    {value ? null : (
                        <span
                            aria-hidden='true'
                            className={cn(
                                'pointer-events-none absolute inset-s-3.5 top-3',
                                BODY_TEXT_CLASS,
                                isInvalid ? 'text-destructive' : 'text-muted-foreground',
                            )}>
                            {BODY_PLACEHOLDER}
                        </span>
                    )}
                    <div
                        ref={editorRef}
                        id={id}
                        role='textbox'
                        aria-multiline
                        aria-label='본문'
                        aria-invalid={isInvalid}
                        aria-describedby={describedBy}
                        contentEditable='plaintext-only'
                        suppressContentEditableWarning
                        spellCheck={false}
                        onInput={handleInput}
                        onKeyDown={handleBodyKeyDown}
                        onKeyUp={handleCaretMove}
                        onMouseUp={handleCaretMove}
                        onBlur={handleBodyBlur}
                        onPaste={handlePaste}
                        onCompositionStart={handleCompositionStart}
                        onCompositionEnd={handleCompositionEnd}
                        className={cn('flex-1 px-3.5 py-3 whitespace-pre-wrap text-foreground focus-visible:-outline-offset-1', BODY_TEXT_CLASS)}>
                        {initialContent}
                    </div>
                    <TypingMenu
                        label='넣을 것'
                        query={slashQuery}
                        keyHandlerRef={menuKeyHandlerRef}
                        listItems={listCommands}
                        onSelect={handleCommandSelect}
                    />
                </div>
            </VirtualScroll>
            <div className='flex h-8 shrink-0 items-center justify-between gap-3 border-t border-border bg-muted/20 px-3.5 text-2xs text-muted-foreground'>
                {error ?? <span className='font-mono'>{FORMAT_NAME}</span>}
                <span className='shrink-0'>
                    <CountText value={lineCount} unit='줄' /> · <CountText value={value.length} unit='자' />
                </span>
            </div>
            {isPickerOpen ? (
                <ArticlePickerDialog
                    locale='ko'
                    onPick={(article) => applyEdit(createCardInsertion(readText(), readSelection().end, article), { shouldFocus: false })}
                    onClose={() => setIsPickerOpen(false)}
                    onCloseAutoFocus={(event) => {
                        event.preventDefault()
                        restoreFocus()
                    }}
                />
            ) : null}
        </div>
    )
}
