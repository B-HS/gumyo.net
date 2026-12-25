import { describe, it, expect, afterEach, mock } from 'bun:test'
import { render, fireEvent, waitFor } from '@testing-library/react'
import { Editor } from '@tiptap/core'
import type { SubmitEvent } from 'react'
import StarterKit from '@tiptap/starter-kit'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { LinkPopover } from '@features/mail/mail-editor/link-popover'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'

const editors: Editor[] = []

const createEditor = (content = '<p>hello</p>') => {
    const element = document.createElement('div')
    document.body.appendChild(element)
    const editor = new Editor({ element, extensions: [StarterKit], content })
    editors.push(editor)
    editor.commands.selectAll()
    return editor
}

afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy())
})

describe('LinkPopover inside a compose form', () => {
    it('inserts the link without submitting the surrounding form', async () => {
        const editor = createEditor()
        const handleOuterSubmit = mock((event: SubmitEvent<HTMLFormElement>) => event.preventDefault())
        const { getByRole, getByPlaceholderText } = render(
            <TooltipProvider>
                <form onSubmit={handleOuterSubmit}>
                    <LinkPopover editor={editor} />
                </form>
            </TooltipProvider>,
            { wrapper: createMailWrapper() },
        )

        fireEvent.click(getByRole('button', { name: 'Link' }))
        await waitFor(() => expect(getByPlaceholderText('Enter URL')).toBeDefined())
        const urlInput = getByPlaceholderText('Enter URL')
        fireEvent.focusIn(urlInput)
        fireEvent.change(urlInput, { target: { value: 'https://example.com' } })
        fireEvent.keyUp(urlInput)
        fireEvent.click(getByRole('button', { name: 'Insert' }))

        expect(handleOuterSubmit).not.toHaveBeenCalled()
        expect(editor.getHTML()).toContain('href="https://example.com"')
    })

    it('shows the link cell as pressed inside a link and removes the link from the popover', async () => {
        const editor = createEditor('<p><a href="https://old.example.com">hello</a></p>')
        const { getByRole, findByRole } = render(
            <TooltipProvider>
                <LinkPopover editor={editor} />
            </TooltipProvider>,
            { wrapper: createMailWrapper() },
        )

        const trigger = getByRole('button', { name: 'Link' })
        expect(trigger.getAttribute('aria-pressed')).toBe('true')

        fireEvent.click(trigger)
        expect(getByRole('textbox', { name: 'Enter URL' })).toHaveProperty('value', 'https://old.example.com')
        fireEvent.click(await findByRole('button', { name: 'Remove' }))

        expect(editor.getHTML()).not.toContain('href=')
    })
})
