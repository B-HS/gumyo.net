import { describe, it, expect, afterEach } from 'bun:test'
import { render, fireEvent } from '@testing-library/react'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { Color, TextStyle } from '@tiptap/extension-text-style'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { ColorPicker } from '@features/mail/mail-editor/color-picker'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'

const editors: Editor[] = []

const createEditor = () => {
    const element = document.createElement('div')
    document.body.appendChild(element)
    const editor = new Editor({ element, extensions: [StarterKit, TextStyle, Color], content: '<p>hello</p>' })
    editors.push(editor)
    editor.commands.selectAll()
    return editor
}

afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy())
})

describe('ColorPicker', () => {
    it('grows every swatch to 44px on a coarse pointer and applies the picked color', async () => {
        const editor = createEditor()
        const { getByRole, findByRole } = render(
            <TooltipProvider>
                <EditorToolbar label='Formatting'>
                    <ColorPicker editor={editor} />
                </EditorToolbar>
            </TooltipProvider>,
            { wrapper: createMailWrapper() },
        )

        fireEvent.click(getByRole('button', { name: 'Text color' }))
        const swatch = await findByRole('button', { name: 'Red' })

        expect(swatch.className.split(' ')).toContain('pointer-coarse:size-11')
        fireEvent.click(swatch)
        expect(editor.getHTML()).toContain('color: #ef4444')
    })
})
