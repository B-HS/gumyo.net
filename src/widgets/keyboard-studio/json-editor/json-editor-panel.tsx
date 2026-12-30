'use client'

import { json } from '@codemirror/lang-json'
import CodeMirror, { type BasicSetupOptions, EditorView, ExternalChange } from '@uiw/react-codemirror'
import { Braces } from 'lucide-react'
import { useTheme } from 'next-themes'
import { type FC, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { cn } from '@sharpening/core/lib/cn'
import { formatKleJson, tryParseKleRows } from '@entities/keyboard-studio/kle/format'
import { getKeyboardBoundsU } from '@entities/keyboard-studio/kle/geometry'
import type { KleKeyboard } from '@entities/keyboard-studio/kle/types'
import { DimensionText } from '@features/keyboard-studio/dimension-text/dimension-text'
import { EditorSkeleton } from '@features/keyboard-studio/editor-skeleton/editor-skeleton'
import { StatusBar } from '@features/keyboard-studio/status-bar/status-bar'
import { getKeyUnit } from '@shared/keyboard-studio/lib/get-key-unit'
import { BarButton } from '@shared/ui/bar-button'
import { CountText } from '@shared/ui/count-text'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SCROLLBAR_SPACE_CLASS } from '@shared/ui/scrollbar-space.constant'
import { Scrollbar } from '@shared/ui/scrollbar.client'
import { SectionBar } from '@shared/ui/section-bar'
import { DARK_EDITOR_THEME, LIGHT_EDITOR_THEME } from '@widgets/keyboard-studio/json-editor/json-editor-theme.constant'
import { jsonHighlight } from '@widgets/keyboard-studio/json-editor/json-highlight'

export type JsonEditorPanelProps = {
    value: string
    onChange: (next: string) => void
    keyboard: KleKeyboard | null
    error: string | null
}

const PANEL_TITLE = 'Layout JSON'
const EDITOR_EXTENSIONS = [json(), jsonHighlight, EditorView.contentAttributes.of({ 'aria-label': PANEL_TITLE })]
const EDITOR_BASIC_SETUP: BasicSetupOptions = {
    lineNumbers: true,
    foldGutter: false,
    highlightActiveLine: true,
    highlightActiveLineGutter: true,
    bracketMatching: true,
    autocompletion: false,
    highlightSelectionMatches: false,
    syntaxHighlighting: false,
}

/** Puts a new `value` into the editor at once. The wrapper of CodeMirror alone holds it back while the user types, and then writes over what was typed since. */
export const JsonEditorPanel: FC<JsonEditorPanelProps> = ({ value, onChange, keyboard, error }) => {
    const editorRef = useRef<EditorView | null>(null)
    const scrollerRef = useRef<HTMLElement | null>(null)
    const [isEditorReady, setIsEditorReady] = useState(false)

    const { resolvedTheme } = useTheme()

    const bounds = keyboard ? getKeyboardBoundsU(keyboard.keys) : null

    const handleFormat = () => {
        const rows = tryParseKleRows(value)
        if (!rows) {
            toast.error('Cannot format invalid JSON')
            return
        }
        onChange(formatKleJson(rows))
    }

    useLayoutEffect(() => {
        const editor = editorRef.current
        if (!editor || editor.state.doc.toString() === value) return
        editor.dispatch({
            changes: { from: 0, to: editor.state.doc.length, insert: value },
            annotations: ExternalChange.of(true),
        })
    }, [value])

    return (
        <div data-slot='json-editor-panel' className='flex h-full min-h-0 flex-col bg-card'>
            <SectionBar title={PANEL_TITLE} className='h-sub-bar' end={<BarButton label='Format' icon={<Braces />} onClick={handleFormat} />} />
            <div className={cn('relative min-h-0 flex-1 overflow-hidden', SCROLLBAR_SPACE_CLASS)}>
                {isEditorReady ? null : <EditorSkeleton className='pointer-events-none absolute inset-0 px-3 py-2' />}
                <CodeMirror
                    value={value}
                    onChange={onChange}
                    onCreateEditor={(editor) => {
                        editorRef.current = editor
                        scrollerRef.current = editor.scrollDOM
                        setIsEditorReady(true)
                    }}
                    theme={resolvedTheme === 'dark' ? DARK_EDITOR_THEME : LIGHT_EDITOR_THEME}
                    extensions={EDITOR_EXTENSIONS}
                    basicSetup={EDITOR_BASIC_SETUP}
                    height='100%'
                    className='h-full'
                />
                {isEditorReady ? <Scrollbar targetRef={scrollerRef} orientation='both' /> : null}
            </div>
            <StatusBar>
                <span aria-hidden='true' className={cn('size-2 shrink-0 rounded-xs', error ? 'bg-destructive' : 'bg-success')} />
                {error ? null : (
                    <>
                        <span className='truncate font-medium'>{keyboard?.meta.name || 'Untitled layout'}</span>
                        <CountText value={keyboard?.keys.length ?? 0} unit={` ${getKeyUnit(keyboard?.keys.length ?? 0)}`} />
                        <DimensionText width={(bounds?.width ?? 0).toFixed(2)} height={(bounds?.height ?? 0).toFixed(2)} unit='u' />
                    </>
                )}
                <div role='status' className={cn('flex min-w-0 self-stretch', error && '-me-3 -ms-3 flex-1')}>
                    {error ? (
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    variant='ghost'
                                    size='xs'
                                    className='h-full min-w-0 flex-1 justify-start px-3 font-mono text-2xs font-normal text-destructive hover:text-destructive'>
                                    <span className='truncate'>{error}</span>
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                side='top'
                                align='start'
                                aria-label='Layout error'
                                className='flex max-h-60 w-80 max-w-[calc(100vw-1rem)] flex-col p-0'>
                                <ScrollFrame contentClassName='p-3 font-mono leading-relaxed wrap-anywhere whitespace-pre-wrap'>{error}</ScrollFrame>
                            </PopoverContent>
                        </Popover>
                    ) : null}
                </div>
            </StatusBar>
        </div>
    )
}
