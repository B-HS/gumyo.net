import { afterEach, describe, expect, test } from 'bun:test'
import { fireEvent, render, screen } from '@testing-library/react'
import { Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { TooltipProvider } from '@sharpening/core/components/tooltip'
import { LinkPopover } from '@features/mail/mail-editor/link-popover'
import { EditorToolbar } from '@shared/ui/editor-toolbar'
import { createMailWrapper } from '@tests/support/mail/mail-wrapper'

const editors: Editor[] = []

const openPopover = async (content: string, hasSelection = true) => {
    const element = document.createElement('div')
    document.body.appendChild(element)
    const editor = new Editor({ element, extensions: [StarterKit], content })
    editors.push(editor)
    if (hasSelection) editor.commands.selectAll()
    render(
        <TooltipProvider>
            <EditorToolbar label='Formatting'>
                <LinkPopover editor={editor} />
            </EditorToolbar>
        </TooltipProvider>,
        { wrapper: createMailWrapper() },
    )
    const trigger = screen.getByRole('button', { name: 'Link' })
    fireEvent.click(trigger)
    const field = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Link address' })
    return { editor, trigger, field }
}

const insert = (field: HTMLInputElement, value: string) => {
    fireEvent.change(field, { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }))
}

afterEach(() => {
    editors.splice(0).forEach((editor) => editor.destroy())
})

describe('링크 창', () => {
    test.each(['https://example.com', 'mailto:someone@example.com'])('고른 글자에 %s 를 건다', async (href) => {
        const { editor, field } = await openPopover('<p>hello</p>')

        insert(field, href)

        expect(editor.getHTML()).toContain(`href="${href}"`)
        expect(editor.getText()).toBe('hello')
    })

    test('고른 글자가 없으면 주소를 글자로 넣는다', async () => {
        const { editor, field } = await openPopover('<p></p>', false)

        insert(field, 'https://example.com')

        expect(editor.getText()).toBe('https://example.com')
        expect(editor.getHTML()).toContain('href="https://example.com"')
    })

    test.each(['', 'example.com', 'javascript:alert(1)'])('쓸 수 없는 주소 "%s" 는 알리고 넣지 않는다', async (value) => {
        const { editor, field } = await openPopover('<p>hello</p>')

        insert(field, value)

        expect(await screen.findByText('Enter an address that starts with https:// or mailto:')).toBeDefined()
        expect(editor.getHTML()).not.toContain('href=')
    })

    test('링크 안에서는 눌린 칸으로 보이고 지금 주소로 시작한다', async () => {
        const { trigger, field } = await openPopover('<p><a href="https://old.example.com">hello</a></p>')

        expect(trigger.getAttribute('aria-pressed')).toBe('true')
        expect(field.value).toBe('https://old.example.com')
    })
})
