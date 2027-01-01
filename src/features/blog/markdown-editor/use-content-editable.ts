import { useEffect, useEffectEvent, useRef, type ClipboardEvent } from 'react'
import { clampSelection } from '@features/blog/markdown-editor/clamp-selection'
import type { TextEdit, TextSelection } from '@features/blog/markdown-editor/markdown-editor.type'
import { getRangeOffsets } from '@features/blog/markdown-editor/get-range-offsets'
import { getSelectionOffsets } from '@features/blog/markdown-editor/get-selection-offsets'
import { readEditorText } from '@features/blog/markdown-editor/read-editor-text'
import { replaceSelection } from '@features/blog/markdown-editor/replace-selection'
import { setSelectionOffsets } from '@features/blog/markdown-editor/set-selection-offsets'
import type { useEditorHistory } from '@features/blog/markdown-editor/use-editor-history'
import { writeEditorText } from '@features/blog/markdown-editor/write-editor-text'

type UseContentEditableProps = {
    value: string
    onChange: (text: string) => void
    history: Pick<ReturnType<typeof useEditorHistory>, 'commit' | 'schedule'>
    onCaretChange: (text: string, selection: TextSelection) => void
}

const LINE_BREAK_PATTERN = /\r\n?/g
const REPLACEMENT_INPUT_TYPE = 'insertReplacementText'
const TEXT_INPUT_TYPES: ReadonlySet<string> = new Set(['insertText', REPLACEMENT_INPUT_TYPE])

type ApplyEditOptions = { shouldRecord?: boolean; shouldFocus?: boolean }

export const useContentEditable = ({ value, onChange, history, onCaretChange }: UseContentEditableProps) => {
    const editorRef = useRef<HTMLDivElement>(null)
    const isComposingRef = useRef(false)
    const selectionRef = useRef<TextSelection>({ start: value.length, end: value.length })

    const readText = () => (editorRef.current ? readEditorText(editorRef.current) : value)

    const readSelection = () => {
        const offsets = editorRef.current ? getSelectionOffsets(editorRef.current) : null
        selectionRef.current = clampSelection(readText(), offsets ?? selectionRef.current)

        return selectionRef.current
    }

    const applyEdit = ({ text, selection }: TextEdit, { shouldRecord = true, shouldFocus = true }: ApplyEditOptions = {}) => {
        const root = editorRef.current
        const nextSelection = clampSelection(text, selection)

        if (root) {
            const isFocused = document.activeElement === root
            writeEditorText(root, text)

            if (shouldFocus || isFocused) {
                if (!isFocused) root.focus({ preventScroll: true })
                setSelectionOffsets(root, nextSelection)
            }
        }

        selectionRef.current = nextSelection
        onChange(text)
        onCaretChange(text, nextSelection)
        if (shouldRecord) history.commit(text)
    }

    /** Gives the focus back to where the last edit or the caret was. */
    const restoreFocus = () => {
        const root = editorRef.current
        if (!root) return

        root.focus({ preventScroll: true })
        setSelectionOffsets(root, selectionRef.current)
    }

    const handleInput = () => {
        const text = readText()
        const selection = readSelection()
        onChange(text)
        onCaretChange(text, selection)
        if (!isComposingRef.current) history.schedule(text)
    }

    const handleCaretMove = () => onCaretChange(readText(), readSelection())

    const handleBlur = () => history.commit(readText())

    const insertText = (text: string, selection = readSelection()) =>
        applyEdit(replaceSelection(readText(), selection, text.replace(LINE_BREAK_PATTERN, '\n')))

    const readReplacedSelection = (event: InputEvent) => {
        const [range] = event.inputType === REPLACEMENT_INPUT_TYPE ? event.getTargetRanges() : []
        const offsets = range && editorRef.current ? getRangeOffsets(editorRef.current, range) : null

        return offsets ?? readSelection()
    }

    const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
        event.preventDefault()

        const pastedText = event.clipboardData.getData('text/plain')
        if (pastedText) insertText(pastedText)
    }

    const handleBeforeInput = useEffectEvent((event: InputEvent) => {
        if (!TEXT_INPUT_TYPES.has(event.inputType) || event.isComposing || isComposingRef.current) return

        const text = event.data ?? event.dataTransfer?.getData('text/plain')
        if (!text || !/[\r\n]/.test(text)) return

        event.preventDefault()
        insertText(text, readReplacedSelection(event))
    })

    const handleCompositionStart = () => {
        isComposingRef.current = true
    }

    const handleCompositionEnd = () => {
        isComposingRef.current = false
        handleInput()
    }

    useEffect(() => {
        const root = editorRef.current
        if (!root) return

        const interceptInput = (event: InputEvent) => handleBeforeInput(event)
        root.addEventListener('beforeinput', interceptInput)

        return () => root.removeEventListener('beforeinput', interceptInput)
    }, [])

    useEffect(() => {
        const root = editorRef.current
        if (!root || readEditorText(root) === value) return

        writeEditorText(root, value)
    }, [value])

    return {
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
    }
}
